import { useEffect, useState } from "react";
import { Cable, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useEquipamentos } from "./equipamentoscontexto";
import {
  excluirCaboApi,
  listarCabos,
  salvarCaboApi,
} from "./infraestruturaservice";
import type { CaboRegistro, TipoCabo } from "./cabeamentodata";
import { ROTULOS_TIPO_CABO } from "./cabeamentodata";
import FormCabo from "./formcabeamento";
import StatusBadge from "./statusbadge";
import { useAuth } from "./useauth";

const CLASSE_CAMPO = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

function identificadorExtremidade(cabo: CaboRegistro, lado: "origem" | "destino") {
  const extremidade = cabo[lado];
  if (!extremidade) return "Não informado";
  const porta = extremidade.porta === null ? "" : ` · porta ${extremidade.porta}`;
  return `${extremidade.label}${porta}`;
}

function descricaoCabo(cabo: CaboRegistro) {
  if (cabo.tipo === "horizontal") {
    const ponto = cabo.pontoRedeNome ? ` · ponto ${cabo.pontoRedeNome}` : "";
    return `${cabo.localOrigemNome ?? "Local não informado"} → ${cabo.patchPanelNome ?? "Patch Panel não informado"} · porta ${cabo.portaPatchPanel ?? "—"} → ${cabo.rackDestinoNome ?? "Rack não informado"}${ponto}`;
  }
  if (cabo.tipo === "backbone") {
    const meio = cabo.meio === "fibra_optica"
      ? `${cabo.tipoFibra ?? "Fibra"} · ${cabo.quantidadeFibras ?? "—"} fibras`
      : cabo.categoria ?? "Cobre";
    return `${cabo.rackOrigemNome ?? "Rack não informado"} → ${cabo.rackDestinoNome ?? "Rack não informado"} · ${meio}`;
  }
  const meio = cabo.meio === "fibra_optica" ? cabo.tipoFibra : cabo.categoria;
  return `${identificadorExtremidade(cabo, "origem")} → ${identificadorExtremidade(cabo, "destino")} · ${meio ?? "Tipo não informado"}`;
}

export default function Cabeamento() {
  const { usuario } = useAuth();
  const podeEditar = usuario?.cargo === "administrador" || usuario?.cargo === "gerente";
  const { locais, racks, switches, patchPanels, dispositivos, pontos } = useEquipamentos();
  const [cabos, setCabos] = useState<CaboRegistro[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [formAberto, setFormAberto] = useState(false);
  const [edicao, setEdicao] = useState<CaboRegistro | undefined>();
  const [filtroTipo, setFiltroTipo] = useState<TipoCabo | "todos">("todos");
  const [filtroLocalRack, setFiltroLocalRack] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("todos");
  const [filtroCodigo, setFiltroCodigo] = useState("");

  useEffect(() => {
    let ativo = true;
    listarCabos()
      .then((dados) => {
        if (ativo) setCabos(dados);
      })
      .catch((error: unknown) => {
        if (ativo) setErro(error instanceof Error ? error.message : "Não foi possível carregar o cabeamento.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  function racksDoCabo(cabo: CaboRegistro) {
    const ids = [
      cabo.rackId,
      cabo.rackOrigemId,
      cabo.rackDestinoId,
      cabo.patchPanelId ? patchPanels.find((item) => item.id === cabo.patchPanelId)?.rackId : null,
    ];
    for (const extremidade of [cabo.origem, cabo.destino]) {
      if (!extremidade) continue;
      if (extremidade.tipo === "patch_panel") {
        ids.push(patchPanels.find((item) => item.id === extremidade.id)?.rackId ?? null);
      } else if (extremidade.tipo === "switch") {
        ids.push(switches.find((item) => item.id === extremidade.id)?.rackId ?? null);
      } else if (extremidade.tipo === "dispositivo") {
        ids.push(dispositivos.find((item) => item.id === extremidade.id)?.rackId ?? null);
      } else if (extremidade.tipo === "ponto") {
        const ponto = pontos.find((item) => item.dbId === extremidade.id);
        const pp = patchPanels.find((item) => item.id === ponto?.patchPanelId);
        const sw = switches.find((item) => item.id === ponto?.switchId);
        ids.push(pp?.rackId ?? sw?.rackId ?? null);
      }
    }
    return ids.filter((id): id is string => id !== null);
  }

  function locaisDoCabo(cabo: CaboRegistro) {
    const ids = [cabo.localOrigemId];
    for (const extremidade of [cabo.origem, cabo.destino]) {
      if (!extremidade) continue;
      if (extremidade.tipo === "ponto") {
        ids.push(pontos.find((item) => item.dbId === extremidade.id)?.localId ?? null);
      } else if (extremidade.tipo === "dispositivo") {
        const dispositivo = dispositivos.find((item) => item.id === extremidade.id);
        ids.push(dispositivo?.localId ?? racks.find((rack) => rack.id === dispositivo?.rackId)?.localId ?? null);
      } else if (extremidade.tipo === "patch_panel" || extremidade.tipo === "switch") {
        const rackId = extremidade.tipo === "patch_panel"
          ? patchPanels.find((item) => item.id === extremidade.id)?.rackId
          : switches.find((item) => item.id === extremidade.id)?.rackId;
        ids.push(racks.find((rack) => rack.id === rackId)?.localId ?? null);
      }
    }
    return ids.filter((id): id is string => id !== null);
  }

  const filtrados = cabos.filter((cabo) => {
    if (filtroTipo !== "todos" && cabo.tipo !== filtroTipo) return false;
    if (filtroStatus !== "todos" && cabo.status !== filtroStatus) return false;
    if (filtroCodigo && !cabo.codigo.toLowerCase().includes(filtroCodigo.trim().toLowerCase())) return false;
    if (filtroLocalRack.startsWith("local:") && !locaisDoCabo(cabo).includes(filtroLocalRack.slice(6))) return false;
    if (filtroLocalRack.startsWith("rack:") && !racksDoCabo(cabo).includes(filtroLocalRack.slice(5))) return false;
    return true;
  });

  async function salvar(dados: Parameters<typeof salvarCaboApi>[0], id?: string) {
    const salvo = await salvarCaboApi(dados, id);
    setCabos((atuais) => id
      ? atuais.map((cabo) => cabo.id === id ? salvo : cabo)
      : [salvo, ...atuais]);
    setEdicao(undefined);
    setFormAberto(false);
  }

  async function excluir(cabo: CaboRegistro) {
    if (!window.confirm(`Excluir o cabeamento ${cabo.codigo}?`)) return;
    setErro(null);
    try {
      await excluirCaboApi(cabo.id);
      setCabos((atuais) => atuais.filter((item) => item.id !== cabo.id));
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível excluir o cabeamento.");
    }
  }

  return (
    <div className="space-y-5">
      {erro && <p role="alert" className="rounded-md border border-red-800/50 bg-red-950/40 px-3 py-2 text-sm text-red-300">{erro}</p>}

      {formAberto && (
        <FormCabo
          key={edicao?.id ?? "novo"}
          cabos={cabos}
          inicial={edicao}
          aoCancelar={() => {
            setEdicao(undefined);
            setFormAberto(false);
          }}
          aoSalvar={salvar}
        />
      )}

      <Card className="border-slate-800 bg-slate-950/30">
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-slate-100">
              <Cable size={18} className="text-sky-400" /> Cabeamento
            </CardTitle>
            <CardDescription className="mt-1 text-slate-400">
              Registre enlaces permanentes, backbone e Patch Cords sem presumir conexões não documentadas.
            </CardDescription>
          </div>
          {podeEditar && (
            <Button onClick={() => {
              setEdicao(undefined);
              setFormAberto((aberto) => !aberto);
            }}>
              <Plus size={16} /> Adicionar cabeamento
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="space-y-1.5 text-sm">
              <span>Tipo</span>
              <select className={CLASSE_CAMPO} value={filtroTipo} onChange={(event) => setFiltroTipo(event.target.value as TipoCabo | "todos")}>
                <option value="todos">Todos os tipos</option>
                <option value="horizontal">Cabeamento horizontal</option>
                <option value="backbone">Vertical (Backbone)</option>
                <option value="patch_cord">Patch Cord</option>
              </select>
            </label>
            <label className="space-y-1.5 text-sm">
              <span>Local ou rack</span>
              <select className={CLASSE_CAMPO} value={filtroLocalRack} onChange={(event) => setFiltroLocalRack(event.target.value)}>
                <option value="">Todos os locais e racks</option>
                <optgroup label="Locais">
                  {locais.filter((item) => item.ativo !== false).map((local) => (
                    <option key={local.id} value={`local:${local.id}`}>{local.nome} · {local.andar}</option>
                  ))}
                </optgroup>
                <optgroup label="Racks">
                  {racks.filter((item) => item.ativo !== false).map((rack) => (
                    <option key={rack.id} value={`rack:${rack.id}`}>{rack.nome}</option>
                  ))}
                </optgroup>
              </select>
            </label>
            <label className="space-y-1.5 text-sm">
              <span>Status</span>
              <select className={CLASSE_CAMPO} value={filtroStatus} onChange={(event) => setFiltroStatus(event.target.value)}>
                <option value="todos">Todos os status</option>
                {["Ativo", "Inativo", "Defeito", "Reservado"].map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-sm">
              <span>Identificação</span>
              <Input value={filtroCodigo} onChange={(event) => setFiltroCodigo(event.target.value)} placeholder="Buscar ID..." />
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-left text-xs uppercase text-slate-400">
                  <th className="py-3 pr-4 font-medium">Identificação</th>
                  <th className="py-3 pr-4 font-medium">Tipo</th>
                  <th className="py-3 pr-4 font-medium">Relação documentada</th>
                  <th className="py-3 pr-4 font-medium">Comprimento</th>
                  <th className="py-3 pr-4 font-medium">Status</th>
                  {podeEditar && <th className="py-3 font-medium">Ações</th>}
                </tr>
              </thead>
              <tbody>
                {filtrados.map((cabo) => (
                  <tr key={cabo.id} className="border-b border-slate-800/70 last:border-0 hover:bg-slate-900/50">
                    <td className="py-3 pr-4 font-medium text-slate-100">{cabo.codigo}</td>
                    <td className="py-3 pr-4">
                      <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${
                        cabo.tipo === "horizontal" ? "border-cyan-800 bg-cyan-950/50 text-cyan-300"
                          : cabo.tipo === "backbone" ? "border-violet-800 bg-violet-950/50 text-violet-300"
                            : "border-blue-800 bg-blue-950/50 text-blue-300"
                      }`}>
                        {ROTULOS_TIPO_CABO[cabo.tipo]}
                      </span>
                    </td>
                    <td className="max-w-[35rem] whitespace-normal py-3 pr-4 text-slate-300">{descricaoCabo(cabo)}</td>
                    <td className="py-3 pr-4 text-slate-300">{cabo.comprimentoM} m</td>
                    <td className="py-3 pr-4"><StatusBadge status={cabo.status} /></td>
                    {podeEditar && (
                      <td className="py-3">
                        <div className="flex gap-1">
                          <Button type="button" size="icon" variant="ghost" aria-label={`Editar ${cabo.codigo}`} onClick={() => {
                            setEdicao(cabo);
                            setFormAberto(true);
                            setErro(null);
                          }}>
                            <Pencil size={15} />
                          </Button>
                          <Button type="button" size="icon" variant="ghost" aria-label={`Excluir ${cabo.codigo}`} onClick={() => void excluir(cabo)}>
                            <Trash2 size={15} />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {!carregando && filtrados.length === 0 && (
                  <tr>
                    <td colSpan={podeEditar ? 6 : 5} className="py-10 text-center text-sm text-slate-400">
                      {cabos.length ? "Nenhum cabeamento corresponde aos filtros." : "Nenhum cabeamento cadastrado."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            {carregando && <p role="status" className="py-4 text-sm text-slate-400">Carregando cabeamento...</p>}
            {!carregando && <p className="pt-3 text-xs text-slate-500">{filtrados.length} de {cabos.length} registro(s)</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
