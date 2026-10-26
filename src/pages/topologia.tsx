import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Building2, Info, Network, Server, Waypoints, X } from "lucide-react";
import Layout from "../components/layout";
import { Button } from "@/components/ui/button";
import {
  buscarTopologia,
  type DadosTopologia,
  type PontoTopologia,
} from "../components/infraestruturaservice";

type TipoElemento = "escola" | "local" | "rack" | "switch" | "patch-panel" | "ponto";

interface DadosNo extends Record<string, unknown> {
  titulo: string;
  subtitulo: string;
  tipo: TipoElemento;
  expandido?: boolean;
  expansivel?: boolean;
  aoSelecionar: () => void;
  aoExpandir?: () => void;
}

type NoInfraestrutura = Node<DadosNo>;

function NoTopologia({ id, data }: NodeProps<NoInfraestrutura>) {
  const Icone = data.tipo === "escola" || data.tipo === "local"
    ? Building2
    : data.tipo === "ponto"
      ? Waypoints
      : Server;
  const estilos: Record<TipoElemento, string> = {
    escola: "border-blue-500 bg-blue-950 text-white",
    local: "border-blue-500/70 bg-card text-card-foreground",
    rack: "border-sky-500/70 bg-slate-900 text-slate-100",
    switch: "border-cyan-500/60 bg-slate-900 text-slate-100",
    "patch-panel": "border-indigo-400/60 bg-slate-900 text-slate-100",
    ponto: "border-slate-500/70 bg-slate-800 text-slate-100",
  };

  return (
    <div className={`min-w-52 rounded-xl border p-3 shadow-lg ${estilos[data.tipo]}`}>
      {data.tipo !== "escola" && <Handle type="target" position={Position.Left} />}
      <div className="flex items-start gap-2">
        <Icone size={17} className="mt-0.5 shrink-0 text-sky-400" />
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => data.aoSelecionar()}
            className="block max-w-60 truncate text-left text-sm font-semibold"
            aria-label={`Informações de ${data.titulo}`}
          >
            {data.titulo}
          </button>
          <p className="mt-1 max-w-60 truncate text-xs text-muted-foreground">{data.subtitulo}</p>
        </div>
        {data.tipo !== "escola" && (
          <button
            type="button"
            onClick={() => data.aoSelecionar()}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label={`Informações de ${data.titulo}`}
            title="Informações"
          >
            <Info size={15} />
            <span className="ml-1 text-xs">Informações</span>
          </button>
        )}
      </div>
      {data.expansivel && data.aoExpandir && (
        <button
          type="button"
          onClick={() => data.aoExpandir?.()}
          aria-expanded={data.expandido}
          className="mt-3 w-full rounded-md border border-border/70 px-2 py-1 text-xs text-muted-foreground transition hover:bg-muted"
        >
          {data.expandido ? "Recolher elementos" : "Expandir elementos"}
        </button>
      )}
      {data.tipo !== "escola" && <Handle type="source" position={Position.Right} />}
      {id === "escola" && <Handle type="source" position={Position.Right} />}
    </div>
  );
}

const tiposDeNo = { infraestrutura: NoTopologia };

function valorOuNaoInformado(valor: string | number | null | undefined) {
  return valor === null || valor === undefined || valor === "" ? "Não informado" : String(valor);
}

function Topologia() {
  const [dados, setDados] = useState<DadosTopologia | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [expandidos, setExpandidos] = useState<Set<string>>(() => new Set());
  const [selecionado, setSelecionado] = useState<{ tipo: TipoElemento; id: string } | null>(null);

  const carregar = useCallback(async () => {
    try {
      setDados(await buscarTopologia());
      setErro(null);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar a topologia.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    let ativo = true;
    buscarTopologia()
      .then((dadosAtuais) => {
        if (!ativo) return;
        setDados(dadosAtuais);
        setErro(null);
      })
      .catch((error: unknown) => {
        if (ativo) setErro(error instanceof Error ? error.message : "Não foi possível carregar a topologia.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  function atualizar() {
    setCarregando(true);
    void carregar();
  }

  const { nodes, edges } = useMemo(() => {
    if (!dados) return { nodes: [] as NoInfraestrutura[], edges: [] as Edge[] };

    const nos: NoInfraestrutura[] = [];
    const arestas: Edge[] = [];
    let cursorY = 40;

    for (const local of dados.locais) {
      const racksDoLocal = dados.racks.filter((rack) => rack.localId === local.id);
      const switchesDoLocal = dados.switches.filter((sw) => sw.localId === local.id);
      const patchPanelsDoLocal = dados.patchPanels.filter((pp) => pp.localId === local.id);
      const pontosDoLocal = dados.pontos.filter((ponto) => ponto.localId === local.id);
      const totalEquipamentos = switchesDoLocal.length + patchPanelsDoLocal.length;
      const expandido = expandidos.has(`local:${local.id}`);
      const linhas = expandido
        ? Math.max(1, racksDoLocal.length, totalEquipamentos, pontosDoLocal.length)
        : 1;
      const altura = Math.max(180, linhas * 125);
      const localY = cursorY + altura / 2;
      const localNodeId = `local:${local.id}`;

      nos.push({
        id: localNodeId,
        type: "infraestrutura",
        position: { x: 300, y: localY },
        data: {
          titulo: local.nome,
          subtitulo: `${local.bloco} · ${racksDoLocal.length} rack(s) · ${totalEquipamentos} equipamento(s)`,
          tipo: "local",
          expansivel: true,
          expandido,
          aoSelecionar: () => setSelecionado({ tipo: "local", id: local.id }),
          aoExpandir: () => setExpandidos((atual) => {
            const proximo = new Set(atual);
            if (proximo.has(localNodeId)) proximo.delete(localNodeId);
            else proximo.add(localNodeId);
            return proximo;
          }),
        },
      });
      arestas.push({
        id: `escola-${localNodeId}`,
        source: "escola",
        target: localNodeId,
        type: "smoothstep",
        style: { stroke: "#3b82f6", strokeWidth: 1.5 },
      });

      if (expandido) {
        const rackStep = altura / Math.max(1, racksDoLocal.length);
        racksDoLocal.forEach((rack, index) => {
          const rackNodeId = `rack:${rack.id}`;
          const rackY = cursorY + rackStep * (index + 0.5);
          nos.push({
            id: rackNodeId,
            type: "infraestrutura",
            position: { x: 650, y: rackY },
            data: {
              titulo: rack.nome,
              subtitulo: `${rack.tamanhoU}U · ${valorOuNaoInformado(rack.temperatura)}${rack.temperatura == null ? "" : " °C"}`,
              tipo: "rack",
              aoSelecionar: () => setSelecionado({ tipo: "rack", id: rack.id }),
            },
          });
          arestas.push({
            id: `${localNodeId}-${rackNodeId}`,
            source: localNodeId,
            target: rackNodeId,
            type: "smoothstep",
            style: { stroke: "#0ea5e9", strokeWidth: 1.5 },
          });
        });

        const equipamentos = [
          ...switchesDoLocal.map((item) => ({ ...item, tipo: "switch" as const })),
          ...patchPanelsDoLocal.map((item) => ({ ...item, tipo: "patch-panel" as const })),
        ];
        const equipamentoStep = altura / Math.max(1, equipamentos.length);
        equipamentos.forEach((equipamento, index) => {
          const equipamentoNodeId = `${equipamento.tipo}:${equipamento.id}`;
          const equipamentoY = cursorY + equipamentoStep * (index + 0.5);
          const rackExiste = racksDoLocal.some((rack) => rack.id === equipamento.rackId);
          const modelo = equipamento.tipo === "switch"
            ? dados.switches.find((sw) => sw.id === equipamento.id)?.modelo
            : dados.patchPanels.find((pp) => pp.id === equipamento.id)?.categoria;
          const detalhes = equipamento.tipo === "switch"
            ? modelo ?? "Switch"
            : `Patch panel · ${modelo ?? "categoria não informada"}`;
          const rackId = rackExiste ? `rack:${equipamento.rackId}` : localNodeId;

          nos.push({
            id: equipamentoNodeId,
            type: "infraestrutura",
            position: { x: 1000, y: equipamentoY },
            data: {
              titulo: equipamento.nome,
              subtitulo: detalhes,
              tipo: equipamento.tipo,
              aoSelecionar: () => setSelecionado({ tipo: equipamento.tipo, id: equipamento.id }),
            },
          });
          arestas.push({
            id: `${rackId}-${equipamentoNodeId}`,
            source: rackId,
            target: equipamentoNodeId,
            type: "smoothstep",
            style: { stroke: "#38bdf8", strokeWidth: 1.25 },
          });
        });

        const pontoStep = altura / Math.max(1, pontosDoLocal.length);
        pontosDoLocal.forEach((ponto, index) => {
          const pontoNodeId = `ponto:${ponto.id}`;
          nos.push({
            id: pontoNodeId,
            type: "infraestrutura",
            position: { x: 1370, y: cursorY + pontoStep * (index + 0.5) },
            data: {
              titulo: ponto.nome,
              subtitulo: `${ponto.status} · PP ${ponto.portaPP} ↔ SW ${ponto.portaSW}`,
              tipo: "ponto",
              aoSelecionar: () => setSelecionado({ tipo: "ponto", id: ponto.id }),
            },
          });

        });
      }
      cursorY += altura + 90;
    }

    for (const ponto of dados.pontos) {
      const pontoNodeId = `ponto:${ponto.id}`;
      if (!nos.some((no) => no.id === pontoNodeId)) continue;

      const patchId = `patch-panel:${ponto.patchPanelId}`;
      const switchId = `switch:${ponto.switchId}`;
      if (nos.some((no) => no.id === patchId)) {
        arestas.push({
          id: `${patchId}-${pontoNodeId}`,
          source: patchId,
          target: pontoNodeId,
          label: `Porta ${ponto.portaPP}`,
          type: "smoothstep",
          markerEnd: { type: MarkerType.ArrowClosed },
          style: { stroke: "#a78bfa", strokeWidth: 1.5 },
          labelStyle: { fill: "#a78bfa", fontSize: 11 },
        });
      }
      if (nos.some((no) => no.id === switchId)) {
        arestas.push({
          id: `${pontoNodeId}-${switchId}`,
          source: pontoNodeId,
          target: switchId,
          label: `Porta ${ponto.portaSW}`,
          type: "smoothstep",
          markerEnd: { type: MarkerType.ArrowClosed },
          style: { stroke: "#a78bfa", strokeWidth: 1.5 },
          labelStyle: { fill: "#a78bfa", fontSize: 11 },
        });
      }
    }

    nos.unshift({
      id: "escola",
      type: "infraestrutura",
      position: { x: 20, y: Math.max(40, cursorY / 2) },
      data: {
        titulo: "Escola",
        subtitulo: `${dados.locais.length} local(is) cadastrado(s)`,
        tipo: "escola",
        aoSelecionar: () => undefined,
      },
    });

    return { nodes: nos, edges: arestas };
  }, [dados, expandidos]);

  const detalhe = useMemo(() => {
    if (!dados || !selecionado) return null;
    const { tipo, id } = selecionado;
    if (tipo === "local") {
      const local = dados.locais.find((item) => item.id === id);
      if (!local) return null;
      const racks = dados.racks.filter((rack) => rack.localId === id);
      const switches = dados.switches.filter((item) => item.localId === id);
      const patchPanels = dados.patchPanels.filter((item) => item.localId === id);
      const pontos = dados.pontos.filter((item) => item.localId === id);
      return {
        titulo: local.nome,
        linhas: [
          ["Bloco", local.bloco],
          ["Descrição", valorOuNaoInformado(local.descricao)],
          ["Rack associado", racks.map((rack) => rack.nome).join(", ") || "Não informado"],
          ["Equipamentos", String(switches.length + patchPanels.length)],
          ["Pontos de rede", String(pontos.length)],
        ],
      };
    }
    if (tipo === "rack") {
      const rack = dados.racks.find((item) => item.id === id);
      if (!rack) return null;
      const local = dados.locais.find((item) => item.id === rack.localId);
      const equipamentos = [
        ...dados.switches.filter((item) => item.rackId === id).map((item) => item.nome),
        ...dados.patchPanels.filter((item) => item.rackId === id).map((item) => item.nome),
      ];
      return {
        titulo: rack.nome,
        linhas: [
          ["Local", local ? `${local.nome} · ${local.bloco}` : "Não informado"],
          ["Tamanho", `${rack.tamanhoU}U`],
          ["Temperatura", rack.temperatura == null ? "Não informado" : `${rack.temperatura} °C`],
          ["Equipamentos", equipamentos.join(", ") || "Não informado"],
          ["Ocupação do rack", "Não informada no cadastro"],
        ],
      };
    }
    if (tipo === "switch" || tipo === "patch-panel") {
      const equipamento = tipo === "switch"
        ? dados.switches.find((item) => item.id === id)
        : dados.patchPanels.find((item) => item.id === id);
      if (!equipamento) return null;
      const local = dados.locais.find((item) => item.id === equipamento.localId);
      const rack = dados.racks.find((item) => item.id === equipamento.rackId);
      const conexoes = dados.pontos.filter((ponto) => tipo === "switch"
        ? ponto.switchId === id
        : ponto.patchPanelId === id);
      const sw = tipo === "switch" ? dados.switches.find((item) => item.id === id) : null;
      return {
        titulo: equipamento.nome,
        linhas: [
          ["Tipo", tipo === "switch" ? "Switch" : "Patch panel"],
          ["Fabricante", "Não informado"],
          ["Modelo", sw?.modelo ?? "Não informado"],
          ["Local de instalação", local ? `${local.nome} · ${local.bloco}` : "Não informado"],
          ["Rack", rack?.nome ?? "Não informado"],
          ["Endereço IP", sw?.ip ?? "Não aplicável"],
          ["Status", sw?.status ?? "Não informado"],
          ["Conexões documentadas", conexoes.map((ponto) => {
            if (tipo === "switch") {
              const patch = dados.patchPanels.find((item) => item.id === ponto.patchPanelId);
              return `${ponto.nome}: porta SW ${ponto.portaSW} ↔ ${patch?.nome ?? "patch panel não informado"} porta ${ponto.portaPP}`;
            }
            const switchConectado = dados.switches.find((item) => item.id === ponto.switchId);
            return `${ponto.nome}: porta PP ${ponto.portaPP} ↔ ${switchConectado?.nome ?? "switch não informado"} porta ${ponto.portaSW}`;
          }).join("; ") || "Não informado"],
        ],
      };
    }

    const ponto: PontoTopologia | undefined = dados.pontos.find((item) => item.id === id);
    if (!ponto) return null;
    const local = dados.locais.find((item) => item.id === ponto.localId);
    const patch = dados.patchPanels.find((item) => item.id === ponto.patchPanelId);
    const sw = dados.switches.find((item) => item.id === ponto.switchId);
    return {
      titulo: ponto.nome,
      linhas: [
        ["Tipo", "Ponto de rede"],
        ["Local", local ? `${local.nome} · ${local.bloco}` : "Não informado"],
        ["Categoria", ponto.categoria],
        ["Status", ponto.status],
        ["Patch panel", patch ? `${patch.nome} · porta ${ponto.portaPP}` : "Não informado"],
        ["Switch", sw ? `${sw.nome} · porta ${ponto.portaSW}` : "Não informado"],
      ],
    };
  }, [dados, selecionado]);

  return (
    <div>
      <Layout Titulo="Topologia da Rede" descricao="Explore os locais, racks e conexões documentadas da escola" />
      <div className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Network size={17} />
            <span>Somente visualização · relações vindas dos cadastros do banco de dados</span>
          </div>
          <Button variant="outline" size="sm" onClick={atualizar} disabled={carregando}>
            Atualizar dados
          </Button>
        </div>

        {erro && (
          <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {erro}
          </div>
        )}
        {carregando && <p role="status" className="text-sm text-muted-foreground">Carregando topologia...</p>}
        {!carregando && dados && dados.locais.length === 0 && (
          <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
            Nenhum local cadastrado. Cadastre locais em Configurações para visualizar a infraestrutura.
          </div>
        )}

        {!carregando && dados && dados.locais.length > 0 && (
          <div className="flex min-h-[65vh] min-w-0 flex-col gap-4 md:flex-row">
            <div className="min-h-[65vh] min-w-0 flex-1 overflow-hidden rounded-xl border bg-slate-950/70">
              <ReactFlow
                className="topologia-flow"
                nodes={nodes}
                edges={edges}
                nodeTypes={tiposDeNo}
                fitView
                fitViewOptions={{ padding: 0.2 }}
                nodesDraggable={false}
                nodesConnectable={false}
                elementsSelectable={false}
                proOptions={{ hideAttribution: true }}
              >
                <Background color="#334155" gap={24} />
                <Controls className="topologia-controls" />
                <MiniMap
                  className="topologia-minimap"
                  bgColor="var(--card)"
                  maskColor="var(--topologia-minimap-mask)"
                  nodeColor={(node) => {
                    if (node.id === "escola") return "#2563eb";
                    switch (node.data.tipo) {
                      case "local": return "#1d4ed8";
                      case "rack": return "#0369a1";
                      case "switch": return "#0891b2";
                      case "patch-panel": return "#4f46e5";
                      case "ponto": return "#475569";
                      default: return "#334155";
                    }
                  }}
                  nodeStrokeColor="#60a5fa"
                  pannable
                  zoomable
                />
              </ReactFlow>
            </div>

            {detalhe && (
              <aside className="w-full shrink-0 rounded-xl border bg-card p-4 text-card-foreground md:w-80" aria-label={`Informações de ${detalhe.titulo}`}>
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold">{detalhe.titulo}</h2>
                    <p className="text-xs text-muted-foreground">Informações cadastradas</p>
                  </div>
                  <Button variant="ghost" size="icon" aria-label="Fechar informações" onClick={() => setSelecionado(null)}>
                    <X size={16} />
                  </Button>
                </div>
                <dl className="space-y-3">
                  {detalhe.linhas.map(([rotulo, valor]) => (
                    <div key={rotulo} className="border-b pb-2 last:border-0">
                      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
                      <dd className="mt-1 break-words text-sm">{valorOuNaoInformado(valor)}</dd>
                    </div>
                  ))}
                </dl>
              </aside>
            )}
          </div>
        )}

        {dados && (
          <div className="rounded-lg border border-dashed px-4 py-3 text-xs text-muted-foreground">
            <h2 className="mb-1 font-medium text-foreground">Equipamentos não posicionados</h2>
            O banco atual não registra posições visuais individuais. Os equipamentos são organizados automaticamente
            pelos vínculos de local e rack; arrastar, salvar posições e distinguir itens sem posição dependerá da
            fase de edição protegida por autenticação técnica.
          </div>
        )}
      </div>
    </div>
  );
}

export default Topologia;
