import { useMemo, useState, type FormEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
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
import type { DadosPatchPanel, PatchPanelAdmin } from "./patchpanelsadmindata";
import {
  CATEGORIAS,
  validarFaixaDePortas,
  type Erros,
  type Resultado,
} from "./equipamentosregra";
import { erroDeReducao, pontosPorPortaDoPatchPanel } from "./equipamentoshelpers";
import CampoPortas from "./campoportas";
import PainelPortas from "./painelportas";
import DetalhePorta from "./detalheporta";
import MensagemErro from "./mensagemerro";
import { useEquipamentos } from "./equipamentoscontexto";
import RackUFields from "./rackufields";

interface FormPatchPanelProps {
  inicial?: PatchPanelAdmin; // presente = modo edição
  aoSalvar: (dados: DadosPatchPanel) => Promise<Resultado>;
  aoCancelar: () => void;
}

// Formulário + painel visual do patch panel. O painel mostra, ao vivo, a quantidade de portas digitada.
function FormPatchPanel({ inicial, aoSalvar, aoCancelar }: FormPatchPanelProps) {
  const { pontos, racks, locais } = useEquipamentos();
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [rackId, setRackId] = useState(inicial?.rackId ?? "");
  const [rackPosicaoU, setRackPosicaoU] = useState<number | null>(inicial?.rackPosicaoU ?? null);
  const [alturaU, setAlturaU] = useState(inicial?.alturaU ?? 1);
  const [categoria, setCategoria] = useState(inicial?.categoria ?? "");
  const [portasTotal, setPortasTotal] = useState(inicial ? String(inicial.portasTotal) : "");

  const [erros, setErros] = useState<Erros>({});
  const [portaSelecionada, setPortaSelecionada] = useState<number | null>(null);
  const [salvando, setSalvando] = useState(false);

  const ocupacao = useMemo(
    () => (inicial ? pontosPorPortaDoPatchPanel(pontos, inicial.id) : new Map()),
    [inicial, pontos]
  );

  const total = portasTotal === "" ? NaN : Number(portasTotal);

  // Validação ao vivo do total de portas (faixa mínima/máxima e portas já em uso)
  const erroAoVivo =
    portasTotal === "" ? undefined : validarFaixaDePortas(total) ?? erroDeReducao(total, ocupacao) ?? undefined;
  const erroPortas = erroAoVivo ?? erros.portasTotal;

  function limpar(campo: string) {
    setErros((atual) => ({ ...atual, [campo]: "" }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSalvando(true);
    try {
      const resultado = await aoSalvar({ nome, rackId, rackPosicaoU, alturaU, categoria, portasTotal: total });
      if (!resultado.ok) setErros(resultado.erros);
    } finally {
      setSalvando(false);
    }
  }

  const portaValida = portaSelecionada !== null && portaSelecionada <= total;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <Card className="p-6">
        <CardContent className="p-0">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <MensagemErro texto={erros.geral} />

            <div className="space-y-1.5">
              <Label htmlFor="nome">Nome do patch panel</Label>
              <Input
                id="nome"
                placeholder="Ex: PP-A1"
                value={nome}
                onChange={(e) => {
                  setNome(e.target.value);
                  limpar("nome");
                }}
              />
              <MensagemErro texto={erros.nome} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rack">Rack onde está instalado</Label>
              <Select
                value={rackId}
                onValueChange={(valor) => {
                  setRackId(valor ?? "");
                  limpar("rackId");
                }}
              >
                <SelectTrigger className="w-full" id="rack">
                  <SelectValue placeholder="Selecione um rack" />
                </SelectTrigger>
                <SelectContent>
                  {racks.filter((rack) => rack.ativo !== false || rack.id === rackId).map((rack) => (
                    <SelectItem key={rack.id} value={rack.id}>
                      {rack.nome} · {locais.find((local) => local.id === rack.localId)?.nome ?? "Local não informado"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {rackId && (
                <p className="text-xs text-muted-foreground">
                  Local: {locais.find((local) => local.id === racks.find((rack) => rack.id === rackId)?.localId)?.nome ?? "Não informado"} (definido pelo rack)
                </p>
              )}
              <MensagemErro texto={erros.rackId} />
            </div>

            <RackUFields
              tamanhoU={racks.find((rack) => rack.id === rackId)?.tamanhoU}
              rackPosicaoU={rackPosicaoU}
              alturaU={alturaU}
              erros={erros}
              aoMudarPosicao={setRackPosicaoU}
              aoMudarAltura={setAlturaU}
            />

            <div className="space-y-1.5">
              <Label htmlFor="categoria">Categoria</Label>
              <Select
                value={categoria}
                onValueChange={(valor) => {
                  setCategoria(valor ?? "");
                  limpar("categoria");
                }}
              >
                <SelectTrigger className="w-full" id="categoria">
                  <SelectValue placeholder="Selecione a categoria" />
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

            <CampoPortas
              id="portas"
              valor={portasTotal}
              aoMudar={(valor) => {
                setPortasTotal(valor);
                limpar("portasTotal");
              }}
              erro={erroPortas}
              sugestoes={[12, 24, 48]}
            />

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={salvando} className="bg-blue-600 text-white hover:bg-blue-700">
                {salvando ? "Salvando..." : inicial ? "Salvar alterações" : "Cadastrar patch panel"}
              </Button>
              <Button type="button" variant="outline" onClick={aoCancelar}>
                Cancelar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="min-w-0 p-6">
        <CardContent className="space-y-4 p-0">
          <h2 className="font-semibold">Painel frontal</h2>
          <PainelPortas
            tipo="patch"
            titulo={`${nome.trim() || "Novo patch panel"}${categoria ? ` · ${categoria}` : ""}`}
            total={total}
            ocupacao={ocupacao}
            selecionada={portaValida ? portaSelecionada : null}
            aoSelecionar={setPortaSelecionada}
          />
          {portaValida && portaSelecionada !== null && (
            <DetalhePorta
              equipamento={nome.trim() || "Novo patch panel"}
              porta={portaSelecionada}
              ponto={ocupacao.get(portaSelecionada)}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default FormPatchPanel;