import { useMemo, useState, type FormEvent } from "react";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import LocalCombobox from "./localcombobox";
import MensagemErro from "./mensagemerro";
import EtapasPonto from "@/components/etapasponto";
import EtapaEquipamento from "@/components/etapaequipamento";
import { useEquipamentos } from "./equipamentoscontexto";
import { encontrarLocal, rotuloDoLocal } from "./localutils";
import { STATUS_DE_PONTO, proximoIdDePonto, type PontoAdmin } from "./pontosadmindata";
import {
  CATEGORIAS,
  validarPonto,
  type Erros,
  type ModoDeSalvar,
  type Resultado,
} from "./equipamentosregra";
import { pontosPorPortaDoPatchPanel, pontosPorPortaDoSwitch } from "./equipamentoshelpers";
import type { Status } from "./statusbadge";

const ETAPAS = ["Ponto", "Switch (opcional)", "Patch panel (opcional)"];

// Quais campos (chaves de erro) pertencem a cada etapa
const CAMPOS_DA_ETAPA: string[][] = [
  ["id", "local", "categoria", "status"],
  ["switchId", "portaSW"],
  ["patchPanelId", "portaPP"],
];

interface FormPontoProps {
  inicial?: PontoAdmin; // presente = modo edição
  aoSalvar: (dados: PontoAdmin) => Promise<Resultado>;
  aoCancelar: () => void;
}

// As associações de switch e patch panel são opcionais e podem ser documentadas depois.
function FormPonto({ inicial, aoSalvar, aoCancelar }: FormPontoProps) {
  const { pontos, switches, patchPanels, locais, racks, carregando } = useEquipamentos();
  const modo: ModoDeSalvar = inicial ? "editar" : "criar";

  const [etapa, setEtapa] = useState(0);

  const [id, setId] = useState(inicial?.id ?? proximoIdDePonto(pontos));
  const [local, setLocal] = useState(() => {
    const encontrado = locais.find((l) => l.id === inicial?.localId);
    return encontrado ? rotuloDoLocal(encontrado) : "";
  });
  const [categoria, setCategoria] = useState(inicial?.categoria ?? "");
  const [status, setStatus] = useState<Status>(inicial?.status ?? "Ativo");

  const [switchId, setSwitchId] = useState(inicial?.switchId ?? "");
  const [portaSW, setPortaSW] = useState<number | null>(inicial?.portaSW ?? null);
  const [patchPanelId, setPatchPanelId] = useState(inicial?.patchPanelId ?? "");
  const [portaPP, setPortaPP] = useState<number | null>(inicial?.portaPP ?? null);

  const [erros, setErros] = useState<Erros>({});
  const [salvando, setSalvando] = useState(false);

  const switchEscolhido = switches.find((s) => s.id === switchId);
  const patchEscolhido = patchPanels.find((p) => p.id === patchPanelId);

  // Portas ocupadas por OUTROS pontos (ao editar, a porta do próprio ponto fica livre)
  const ocupacaoSwitch = useMemo(
    () => (switchId ? pontosPorPortaDoSwitch(pontos, switchId, inicial?.id) : new Map<number, PontoAdmin>()),
    [pontos, switchId, inicial]
  );
  const ocupacaoPatch = useMemo(
    () => (patchPanelId ? pontosPorPortaDoPatchPanel(pontos, patchPanelId, inicial?.id) : new Map<number, PontoAdmin>()),
    [pontos, patchPanelId, inicial]
  );

  function limpar(...campos: string[]) {
    setErros((atual) => {
      const novo = { ...atual };
      for (const campo of campos) delete novo[campo];
      return novo;
    });
  }

  function montarDados(): PontoAdmin {
    return {
      id: id.trim(),
      localId: encontrarLocal(local, locais)?.id ?? "",
      patchPanelId: patchPanelId || null,
      portaPP,
      switchId: switchId || null,
      portaSW,
      categoria,
      status,
    };
  }

  // Reaproveita a regra central (a mesma que o store aplica ao salvar), só para os campos da etapa
  function errosDaEtapa(indice: number): Erros {
    const todos = validarPonto(montarDados(), modo, { locais, racks, pontos, switches, patchPanels }, locais);
    const permitidos = CAMPOS_DA_ETAPA[indice];
    return Object.fromEntries(Object.entries(todos).filter(([campo]) => permitidos.includes(campo)));
  }

  function avancar() {
    const daEtapa = errosDaEtapa(etapa);
    setErros(daEtapa);
    if (Object.keys(daEtapa).length === 0) setEtapa(etapa + 1);
  }

  async function finalizar() {
    setSalvando(true);
    try {
      const resultado = await aoSalvar(montarDados());
      if (resultado.ok) return;

      setErros(resultado.erros);
      const primeira = CAMPOS_DA_ETAPA.findIndex((campos) => campos.some((c) => c in resultado.erros));
      if (primeira >= 0) setEtapa(primeira);
    } finally {
      setSalvando(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (etapa < ETAPAS.length - 1) avancar();
    else await finalizar();
  }

  const ultimaEtapa = etapa === ETAPAS.length - 1;
  const categoriaDiferente =
    patchEscolhido !== undefined && categoria !== "" && patchEscolhido.categoria !== categoria;

  return (
    <Card className="w-full max-w-4xl gap-0 overflow-hidden p-0">
      <form onSubmit={handleSubmit} noValidate>
        {/* Cabeçalho: título e progresso */}
        <div className="space-y-5 border-b px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold">
              {inicial ? `Editar ponto ${inicial.id}` : "Novo ponto de rede"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {etapa === 0 && "Informe os dados do ponto. As conexões podem ser documentadas depois."}
              {etapa === 1 && "Escolha o switch e a porta onde o ponto está documentado."}
              {etapa === 2 && "Escolha o patch panel e a porta do cabeamento horizontal, se já estiverem definidos."}
            </p>
          </div>
          <EtapasPonto etapas={ETAPAS} atual={etapa} />
        </div>

        {/* Conteúdo da etapa */}
        <div className="space-y-5 px-6 py-6">
          <MensagemErro texto={erros.geral} />

          {etapa > 0 && (
            <p className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-600">
              <strong className="text-slate-900">{id.trim() || "—"}</strong>
              {" · "}
              {local || "sem local"}
              {categoria && ` · ${categoria}`}
            </p>
          )}

          {etapa === 0 && (
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="id">Código do ponto</Label>
                <Input
                  id="id"
                  className="h-10"
                  placeholder="Ex: PT-009"
                  value={id}
                  disabled={modo === "editar"}
                  onChange={(e) => {
                    setId(e.target.value);
                    limpar("id");
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  {modo === "editar"
                    ? "O código identifica o ponto nos laudos de certificação e não pode ser alterado."
                    : "Sugerimos o próximo código livre. Você pode alterar antes de salvar."}
                </p>
                <MensagemErro texto={erros.id} />
              </div>

              <div className="sm:col-span-2">
                <LocalCombobox
                  id="local"
                  value={local}
                  onChange={(valor) => {
                    setLocal(valor);
                    limpar("local");
                  }}
                  erro={erros.local}
                  locais={locais.filter((item) => item.ativo !== false)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="categoria">Categoria do cabo</Label>
                <Select
                  value={categoria}
                  onValueChange={(valor) => {
                    setCategoria(valor ?? "");
                    limpar("categoria");
                  }}
                >
                  <SelectTrigger id="categoria" className="h-10 w-full">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIAS.map((opcao) => (
                      <SelectItem key={opcao} value={opcao}>
                        {opcao}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <MensagemErro texto={erros.categoria} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="status">Status</Label>
                <Select value={status} onValueChange={(valor) => setStatus(valor as Status)}>
                  <SelectTrigger id="status" className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_DE_PONTO.map((opcao) => (
                      <SelectItem key={opcao} value={opcao}>
                        {opcao}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <MensagemErro texto={erros.status} />
              </div>
            </div>
          )}

          {etapa === 1 && (
            <div className="space-y-4">
              <EtapaEquipamento
                tipo="switch"
                opcoes={switches.filter((s) => s.ativo !== false).map((s) => ({
                  id: s.id,
                  rotulo: `${s.nome} · ${s.modelo} · ${locais.find((localItem) => localItem.id === racks.find((rack) => rack.id === s.rackId)?.localId)?.nome ?? "Não Atribuído"}`,
                }))}
                equipamentoId={switchId}
                aoMudarEquipamento={(novo) => {
                  setSwitchId(novo);
                  setPortaSW(null);
                  limpar("switchId", "portaSW");
                }}
                total={switchEscolhido?.portasTotal}
                titulo={switchEscolhido ? `${switchEscolhido.nome} · ${switchEscolhido.modelo}` : ""}
                ocupacao={ocupacaoSwitch}
                porta={portaSW}
                aoEscolherPorta={(numero) => {
                  setPortaSW(numero);
                  limpar("portaSW");
                }}
                erroEquipamento={erros.switchId}
                erroPorta={erros.portaSW}
              />
              {switchId && (
                <Button type="button" variant="outline" onClick={() => {
                  setSwitchId("");
                  setPortaSW(null);
                  limpar("switchId", "portaSW");
                }}>
                  Remover associação com switch
                </Button>
              )}
              <p className="text-xs text-muted-foreground">Você pode continuar sem selecionar um switch e registrar essa conexão posteriormente.</p>
            </div>
          )}

          {etapa === 2 && (
            <div className="space-y-4">
              <EtapaEquipamento
                tipo="patch"
                opcoes={patchPanels.filter((p) => p.ativo !== false).map((p) => ({
                  id: p.id,
                  rotulo: `${p.nome} · ${p.categoria} · ${locais.find((localItem) => localItem.id === racks.find((rack) => rack.id === p.rackId)?.localId)?.nome ?? "Não Atribuído"}`,
                }))}
                equipamentoId={patchPanelId}
                aoMudarEquipamento={(novo) => {
                  setPatchPanelId(novo);
                  setPortaPP(null);
                  limpar("patchPanelId", "portaPP");
                }}
                total={patchEscolhido?.portasTotal}
                titulo={patchEscolhido ? `${patchEscolhido.nome} · ${patchEscolhido.categoria}` : ""}
                ocupacao={ocupacaoPatch}
                porta={portaPP}
                aoEscolherPorta={(numero) => {
                  setPortaPP(numero);
                  limpar("portaPP");
                }}
                erroEquipamento={erros.patchPanelId}
                erroPorta={erros.portaPP}
              />
              {patchPanelId && (
                <Button type="button" variant="outline" onClick={() => {
                  setPatchPanelId("");
                  setPortaPP(null);
                  limpar("patchPanelId", "portaPP");
                }}>
                  Remover associação com Patch Panel
                </Button>
              )}
              <p className="text-xs text-muted-foreground">O Patch Panel e sua porta também podem ser associados posteriormente.</p>

              {categoriaDiferente && patchEscolhido && (
                <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  Atenção: o ponto está com cabo {categoria}, mas o patch panel {patchEscolhido.nome} é{" "}
                  {patchEscolhido.categoria}. Você pode continuar, mas confira se está correto.
                </p>
              )}

              {switchEscolhido && portaSW !== null && patchEscolhido && portaPP !== null && (
                <div className="rounded-xl border bg-slate-50 p-4 text-sm">
                  <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Resumo da documentação
                  </p>
                  <p>
                    <strong>{id.trim()}</strong> ↔ {patchEscolhido.nome}, porta {portaPP}
                    {" → "}
                    {switchEscolhido.nome}, porta {portaSW}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Isso registra a documentação do cabeamento. Não confirma a conexão física.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Rodapé: navegação */}
        <div className="flex items-center justify-between gap-3 border-t bg-slate-50 px-6 py-4">
          <Button type="button" variant="outline" onClick={aoCancelar}>
            Cancelar
          </Button>

          <div className="flex gap-3">
            {etapa > 0 && (
              <Button type="button" variant="outline" onClick={() => setEtapa(etapa - 1)}>
                Voltar
              </Button>
            )}
            <Button key={etapa} type="submit" disabled={carregando || salvando} className="bg-blue-600 text-white hover:bg-blue-700">
              {carregando ? "Carregando dados..." : salvando ? "Salvando..." : ultimaEtapa ? (inicial ? "Salvar alterações" : "Cadastrar ponto") : "Continuar"}
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}

export default FormPonto;