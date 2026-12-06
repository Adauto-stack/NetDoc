import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  type NodeChange,
  applyNodeChanges,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Building2, Cable, Grip, Info, Network, Pencil, Redo2, Router, Save, Server, Undo2, Waypoints, X } from "lucide-react";
import Layout from "../components/layout";
import { Button } from "@/components/ui/button";
import { useAuth } from "../components/useauth";
import {
  buscarPosicoesTopologia,
  buscarTopologia,
  salvarPosicoesTopologia,
  type DadosTopologia,
  type PosicoesTopologia,
  type PontoTopologia,
} from "../components/infraestruturaservice";

type TipoElemento = "escola" | "local" | "rack" | "switch" | "patch-panel" | "ponto" | "dispositivo";

interface DadosNo extends Record<string, unknown> {
  titulo: string;
  subtitulo: string;
  tipo: TipoElemento;
  expandido?: boolean;
  expansivel?: boolean;
  editavel?: boolean;
  aoSelecionar: () => void;
  aoExpandir?: () => void;
}

type NoInfraestrutura = Node<DadosNo>;

function NoTopologia({ id, data }: NodeProps<NoInfraestrutura>) {
  const Icone = data.tipo === "escola" || data.tipo === "local"
    ? Building2
    : data.tipo === "ponto"
      ? Waypoints
      : data.tipo === "dispositivo"
        ? Cable
        : data.tipo === "switch"
          ? Router
          : Server;
  const rotulos: Record<TipoElemento, string> = {
    escola: "Instituição",
    local: "Local",
    rack: "Rack",
    switch: "Switch",
    "patch-panel": "Patch panel",
    ponto: "Ponto de rede",
    dispositivo: "Dispositivo",
  };
  const estilos: Record<TipoElemento, string> = {
    escola: "border-blue-500 bg-blue-950 text-white",
    local: "border-blue-500/70 bg-card text-card-foreground",
    rack: "border-sky-500/70 bg-slate-900 text-slate-100",
    switch: "border-cyan-500/60 bg-slate-900 text-slate-100",
    "patch-panel": "border-indigo-400/60 bg-slate-900 text-slate-100",
    ponto: "border-slate-500/70 bg-slate-800 text-slate-100",
    dispositivo: "border-emerald-500/70 bg-slate-900 text-slate-100",
  };

  return (
    <div className={`min-w-60 overflow-hidden rounded-xl border shadow-lg ${estilos[data.tipo]} ${data.editavel ? "cursor-grab active:cursor-grabbing" : ""}`}>
      {data.tipo !== "escola" && <Handle type="target" position={Position.Left} />}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-black/10 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Icone size={15} className="shrink-0 text-sky-400" />
          <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {rotulos[data.tipo]}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {data.editavel && <Grip size={14} className="text-muted-foreground" aria-hidden="true" />}
          {data.tipo !== "escola" && (
            <button
              type="button"
              onClick={() => data.aoSelecionar()}
              className="nodrag rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label={`Informações de ${data.titulo}`}
              title="Informações"
            >
              <Info size={15} />
            </button>
          )}
        </div>
      </div>
      <div className="px-3 py-3">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => data.aoSelecionar()}
            className="nodrag block max-w-60 truncate text-left text-sm font-semibold"
            aria-label={`Informações de ${data.titulo}`}
          >
            {data.titulo}
          </button>
          <p className="mt-1 max-w-64 text-xs leading-relaxed text-muted-foreground">{data.subtitulo}</p>
        </div>
        {data.expansivel && data.aoExpandir && (
          <button
            type="button"
            onClick={() => data.aoExpandir?.()}
            aria-expanded={data.expandido}
            className="nodrag mt-3 w-full rounded-md border border-border/70 px-2 py-1.5 text-xs text-muted-foreground transition hover:bg-muted"
          >
            {data.expandido ? "Recolher elementos" : "Expandir elementos"}
          </button>
        )}
      </div>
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
  const { usuario } = useAuth();
  const podeEditar = usuario?.cargo === "administrador" || usuario?.cargo === "gerente";
  const [dados, setDados] = useState<DadosTopologia | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [nosDoFluxo, setNosDoFluxo] = useState<NoInfraestrutura[]>([]);
  const [expandidos, setExpandidos] = useState<Set<string>>(() => new Set());
  const [solicitacaoFoco, setSolicitacaoFoco] = useState<{ localNodeId: string; token: number } | null>(null);
  const [selecionado, setSelecionado] = useState<{ tipo: TipoElemento; id: string } | null>(null);
  const [posicoes, setPosicoes] = useState<PosicoesTopologia>({});
  const [posicoesSalvas, setPosicoesSalvas] = useState<PosicoesTopologia>({});
  const [editandoLayout, setEditandoLayout] = useState(false);
  const [salvandoLayout, setSalvandoLayout] = useState(false);
  const [historico, setHistorico] = useState<{ anteriores: PosicoesTopologia[]; futuras: PosicoesTopologia[] }>({
    anteriores: [],
    futuras: [],
  });
  const nosDoFluxoRef = useRef<NoInfraestrutura[]>([]);
  const ajustarFocoRef = useRef<(nos: NoInfraestrutura[]) => void>(() => undefined);
  const focoAplicadoRef = useRef(0);
  const posicoesAntesArraste = useRef<{
    posicoes: PosicoesTopologia;
    nodePosition: { x: number; y: number };
  } | null>(null);

  const carregar = useCallback(async () => {
    try {
      const [topologia, layout] = await Promise.all([buscarTopologia(), buscarPosicoesTopologia()]);
      setDados(topologia);
      setNosDoFluxo([]);
      nosDoFluxoRef.current = [];
      setPosicoes(layout);
      setPosicoesSalvas(layout);
      setErro(null);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar a topologia.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    let ativo = true;
    Promise.all([buscarTopologia(), buscarPosicoesTopologia()])
      .then(([dadosAtuais, layout]) => {
        if (!ativo) return;
        setDados(dadosAtuais);
        setNosDoFluxo([]);
        nosDoFluxoRef.current = [];
        setPosicoes(layout);
        setPosicoesSalvas(layout);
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

  const alternarExpansao = useCallback((localNodeId: string) => {
    const expandir = !expandidos.has(localNodeId);
    if (expandir) {
      setSolicitacaoFoco((atual) => ({
        localNodeId,
        token: (atual?.token ?? 0) + 1,
      }));
    }
    setExpandidos((atuais) => {
      const proximo = new Set(atuais);
      if (proximo.has(localNodeId)) proximo.delete(localNodeId);
      else proximo.add(localNodeId);
      return proximo;
    });
  }, [expandidos]);

  const { nodes: nodesBase, edges } = useMemo(() => {
    if (!dados) return { nodes: [] as NoInfraestrutura[], edges: [] as Edge[] };

    const nos: NoInfraestrutura[] = [];
    const arestas: Edge[] = [];
    let cursorY = 40;

    for (const local of dados.locais) {
      const racksDoLocal = dados.racks.filter((rack) => rack.localId === local.id);
      const switchesDoLocal = dados.switches.filter((sw) => sw.localId === local.id);
      const patchPanelsDoLocal = dados.patchPanels.filter((pp) => pp.localId === local.id);
      const pontosDoLocal = dados.pontos.filter((ponto) => ponto.localId === local.id);
      const dispositivosDoLocal = dados.dispositivos.filter((dispositivo) => dispositivo.localId === local.id);
      const totalEquipamentos = switchesDoLocal.length + patchPanelsDoLocal.length + dispositivosDoLocal.length;
      const expandido = expandidos.has(`local:${local.id}`);
      const linhas = expandido
        ? Math.max(1, racksDoLocal.length, switchesDoLocal.length + patchPanelsDoLocal.length, pontosDoLocal.length, dispositivosDoLocal.length)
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
          subtitulo: `${local.andar} · ${racksDoLocal.length} rack(s) · ${totalEquipamentos} equipamento(s)`,
          tipo: "local",
          expansivel: true,
          expandido,
          aoSelecionar: () => setSelecionado({ tipo: "local", id: local.id }),
          aoExpandir: () => alternarExpansao(localNodeId),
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
          const portasAssociadas = [
            ponto.patchPanelId && ponto.portaPP !== null ? `PP ${ponto.patchPanelId} porta ${ponto.portaPP}` : null,
            ponto.switchId && ponto.portaSW !== null ? `SW ${ponto.switchId} porta ${ponto.portaSW}` : null,
          ].filter((valor): valor is string => valor !== null);
          nos.push({
            id: pontoNodeId,
            type: "infraestrutura",
            position: { x: 1370, y: cursorY + pontoStep * (index + 0.5) },
            data: {
              titulo: ponto.nome,
              subtitulo: `${ponto.status} · ${portasAssociadas.length ? portasAssociadas.join(" · ") : "sem conexões associadas"}`,
              tipo: "ponto",
              aoSelecionar: () => setSelecionado({ tipo: "ponto", id: ponto.id }),
            },
          });

        });

        const dispositivoStep = altura / Math.max(1, dispositivosDoLocal.length);
        dispositivosDoLocal.forEach((dispositivo, index) => {
          const dispositivoNodeId = `dispositivo:${dispositivo.id}`;
          const ponto = dados.pontos.find((item) => item.id === dispositivo.pontoId);
          const resumoPonto = ponto
            ? `${ponto.nome} · ${dispositivo.switchNome ?? "Switch não informado"} porta ${dispositivo.portaSW ?? "não informada"}`
            : "Sem ponto de rede associado";
          nos.push({
            id: dispositivoNodeId,
            type: "infraestrutura",
            position: { x: 1720, y: cursorY + dispositivoStep * (index + 0.5) },
            data: {
              titulo: dispositivo.identificacao,
              subtitulo: `${dispositivo.tipo}${dispositivo.rackId
                ? ` · ${dispositivo.rackNome ?? "Rack"} · ${dispositivo.rackPosicaoU == null ? "posição não definida" : `U${dispositivo.rackPosicaoU} · ${dispositivo.alturaU}U`}`
                : ` · ${resumoPonto}`}`,
              tipo: "dispositivo",
              aoSelecionar: () => setSelecionado({ tipo: "dispositivo", id: dispositivo.id }),
            },
          });
          const rackAssociado = dados.racks.find((rack) => rack.id === dispositivo.rackId);
          if (rackAssociado) {
            arestas.push({
              id: `rack-${rackAssociado.id}-dispositivo-${dispositivo.id}`,
              source: `rack:${rackAssociado.id}`,
              target: dispositivoNodeId,
              label: "Instalado no rack",
              type: "smoothstep",
              style: { stroke: "#a78bfa", strokeWidth: 1.25 },
              labelStyle: { fill: "#a78bfa", fontSize: 11 },
            });
          }
          if (ponto) {
            arestas.push({
              id: `ponto-${ponto.id}-dispositivo-${dispositivo.id}`,
              source: `ponto:${ponto.id}`,
              target: dispositivoNodeId,
              label: "Conexão documentada",
              type: "smoothstep",
              markerEnd: { type: MarkerType.ArrowClosed },
              style: { stroke: "#34d399", strokeWidth: 1.5 },
              labelStyle: { fill: "#34d399", fontSize: 11 },
            });
          } else if (!rackAssociado) {
            arestas.push({
              id: `${localNodeId}-${dispositivoNodeId}`,
              source: localNodeId,
              target: dispositivoNodeId,
              type: "smoothstep",
              style: { stroke: "#64748b", strokeWidth: 1.25, strokeDasharray: "4 4" },
            });
          }
        });
      }
      cursorY += altura + 90;
    }

    for (const ponto of dados.pontos) {
      const pontoNodeId = `ponto:${ponto.id}`;
      if (!nos.some((no) => no.id === pontoNodeId)) continue;

      const patchId = ponto.patchPanelId ? `patch-panel:${ponto.patchPanelId}` : null;
      const switchId = ponto.switchId ? `switch:${ponto.switchId}` : null;
      if (patchId && ponto.portaPP !== null && nos.some((no) => no.id === patchId)) {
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
      if (switchId && ponto.portaSW !== null && nos.some((no) => no.id === switchId)) {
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
  }, [alternarExpansao, dados, expandidos]);

  const nodes = useMemo(() => {
    const nosAtuais = new Map(nosDoFluxo.map((node) => [node.id, node]));
    return nodesBase.map((node) => {
      const atual = nosAtuais.get(node.id);
      const data = { ...node.data, editavel: editandoLayout };
      return atual
        ? { ...node, ...atual, data }
        : { ...node, data, position: posicoes[node.id] ?? node.position };
    });
  }, [editandoLayout, nodesBase, nosDoFluxo, posicoes]);

  useEffect(() => {
    if (!solicitacaoFoco || !dados || focoAplicadoRef.current === solicitacaoFoco.token) return;
    const { localNodeId, token } = solicitacaoFoco;
    if (!expandidos.has(localNodeId)) return;

    const localId = localNodeId.slice("local:".length);
    const idsDoLocal = new Set([
      localNodeId,
      ...dados.racks.filter((rack) => rack.localId === localId).map((rack) => `rack:${rack.id}`),
      ...dados.switches.filter((sw) => sw.localId === localId).map((sw) => `switch:${sw.id}`),
      ...dados.patchPanels.filter((patchPanel) => patchPanel.localId === localId).map((patchPanel) => `patch-panel:${patchPanel.id}`),
      ...dados.pontos.filter((ponto) => ponto.localId === localId).map((ponto) => `ponto:${ponto.id}`),
      ...dados.dispositivos.filter((dispositivo) => dispositivo.localId === localId).map((dispositivo) => `dispositivo:${dispositivo.id}`),
    ]);
    const nosDoLocal = nodes.filter((node) => idsDoLocal.has(node.id));
    if (nosDoLocal.length === 0) return;

    focoAplicadoRef.current = token;
    const frame = requestAnimationFrame(() => {
      ajustarFocoRef.current(nosDoLocal);
    });
    return () => cancelAnimationFrame(frame);
  }, [dados, expandidos, nodes, solicitacaoFoco]);

  function iniciarEdicaoLayout() {
    setHistorico({ anteriores: [], futuras: [] });
    setEditandoLayout(true);
    setErro(null);
  }

  function capturarPosicoesAtuais() {
    return {
      ...posicoes,
      ...Object.fromEntries(nodes.map((node) => [node.id, node.position])),
    };
  }

  function cancelarEdicaoLayout() {
    setPosicoes(posicoesSalvas);
    setNosDoFluxo((atuais) => {
      const restaurados = atuais.map((node) => ({
        ...node,
        position: posicoesSalvas[node.id] ?? nodesBase.find((base) => base.id === node.id)?.position ?? node.position,
      }));
      nosDoFluxoRef.current = restaurados;
      return restaurados;
    });
    setHistorico({ anteriores: [], futuras: [] });
    posicoesAntesArraste.current = null;
    setEditandoLayout(false);
  }

  function desfazer() {
    const anterior = historico.anteriores.at(-1);
    if (!anterior) return;
    setPosicoes(anterior);
    setNosDoFluxo((atuais) => {
      const restaurados = atuais.map((node) => ({ ...node, position: anterior[node.id] ?? node.position }));
      nosDoFluxoRef.current = restaurados;
      return restaurados;
    });
    setHistorico({
      anteriores: historico.anteriores.slice(0, -1),
      futuras: [...historico.futuras, posicoes],
    });
  }

  function refazer() {
    const futura = historico.futuras.at(-1);
    if (!futura) return;
    setPosicoes(futura);
    setNosDoFluxo((atuais) => {
      const restaurados = atuais.map((node) => ({ ...node, position: futura[node.id] ?? node.position }));
      nosDoFluxoRef.current = restaurados;
      return restaurados;
    });
    setHistorico({
      anteriores: [...historico.anteriores, posicoes],
      futuras: historico.futuras.slice(0, -1),
    });
  }

  function alterarPosicoes(mudancas: NodeChange<NoInfraestrutura>[]) {
    const atualizados = applyNodeChanges(mudancas, nodes);
    nosDoFluxoRef.current = atualizados;
    setNosDoFluxo(atualizados);
  }

  function concluirArraste(_evento: MouseEvent | TouchEvent, node: NoInfraestrutura) {
    const arraste = posicoesAntesArraste.current;
    posicoesAntesArraste.current = null;
    if (!arraste ||
      (arraste.nodePosition.x === node.position.x && arraste.nodePosition.y === node.position.y)) return;
    const atuais = {
      ...capturarPosicoesAtuais(),
      ...Object.fromEntries(nosDoFluxoRef.current.map((item) => [item.id, item.position])),
      [node.id]: node.position,
    };
    setPosicoes(atuais);
    setHistorico((atual) => ({
      anteriores: [...atual.anteriores, arraste.posicoes],
      futuras: [],
    }));
  }

  async function salvarLayout() {
    setSalvandoLayout(true);
    setErro(null);
    try {
      const salvo = await salvarPosicoesTopologia(posicoes);
      setPosicoes(salvo);
      setPosicoesSalvas(salvo);
      setNosDoFluxo((atuais) => {
        const atualizados = atuais.map((node) => ({
          ...node,
          position: salvo[node.id] ?? node.position,
        }));
        nosDoFluxoRef.current = atualizados;
        return atualizados;
      });
      setHistorico({ anteriores: [], futuras: [] });
      setEditandoLayout(false);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível salvar as posições da topologia.");
    } finally {
      setSalvandoLayout(false);
    }
  }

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
      const dispositivos = dados.dispositivos.filter((item) => item.localId === id);
      return {
        titulo: local.nome,
        linhas: [
          ["Andar", local.andar],
          ["Descrição", valorOuNaoInformado(local.descricao)],
          ["Rack associado", racks.map((rack) => rack.nome).join(", ") || "Não informado"],
          ["Equipamentos", String(switches.length + patchPanels.length + dispositivos.length)],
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
        ...dados.dispositivos.filter((item) => item.rackId === id).map((item) => item.identificacao),
      ];
      return {
        titulo: rack.nome,
        linhas: [
          ["Local", local ? `${local.nome} · ${local.andar}` : "Não Atribuído"],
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
          ["Local de instalação", local ? `${local.nome} · ${local.andar}` : "Não Atribuído"],
          ["Rack", rack?.nome ?? "Não informado"],
          ["Endereço IP", sw?.ip ?? "Não aplicável"],
          ["Status", sw?.status ?? "Não informado"],
          ["Conexões documentadas", conexoes.map((ponto) => {
            if (tipo === "switch") {
              const patch = ponto.patchPanelId
                ? dados.patchPanels.find((item) => item.id === ponto.patchPanelId)
                : undefined;
              return `${ponto.nome}: porta SW ${ponto.portaSW ?? "não informada"} ↔ ${patch?.nome ?? "Patch Panel não informado"}${ponto.portaPP === null ? "" : ` porta ${ponto.portaPP}`}`;
            }
            const switchConectado = ponto.switchId
              ? dados.switches.find((item) => item.id === ponto.switchId)
              : undefined;
            return `${ponto.nome}: porta PP ${ponto.portaPP ?? "não informada"} ↔ ${switchConectado?.nome ?? "Switch não informado"}${ponto.portaSW === null ? "" : ` porta ${ponto.portaSW}`}`;
          }).join("; ") || "Não informado"],
        ],
      };
    }

    if (tipo === "dispositivo") {
      const dispositivo = dados.dispositivos.find((item) => item.id === id);
      if (!dispositivo) return null;
      const local = dados.locais.find((item) => item.id === dispositivo.localId);
      return {
        titulo: dispositivo.identificacao,
        linhas: [
          ["Tipo", dispositivo.tipo],
          ["Categoria", dispositivo.categoria === "rede" ? "Dispositivo de rede" : "Equipamento final"],
          ["Local", local ? `${local.nome} · ${local.andar}` : "Não Atribuído"],
          ["Ponto de rede", dispositivo.pontoNome ?? "Não associado"],
          ["Switch e porta", dispositivo.switchNome && dispositivo.portaSW != null
            ? `${dispositivo.switchNome} · porta ${dispositivo.portaSW}`
            : "Não documentados"],
          ["Rack", dispositivo.rackNome ?? "Não associado"],
          ["Posição no rack", dispositivo.rackId
            ? `${dispositivo.rackPosicaoU == null ? "Não definida" : `U${dispositivo.rackPosicaoU}`} · ${dispositivo.alturaU}U`
            : `${dispositivo.alturaU}U · não instalado em rack`],
          ["Endereço IP", "Não informado"],
          ["Status", dispositivo.status],
        ],
      };
    }

    const ponto: PontoTopologia | undefined = dados.pontos.find((item) => item.id === id);
    if (!ponto) return null;
    const local = dados.locais.find((item) => item.id === ponto.localId);
    const patch = ponto.patchPanelId
      ? dados.patchPanels.find((item) => item.id === ponto.patchPanelId)
      : undefined;
    const sw = ponto.switchId
      ? dados.switches.find((item) => item.id === ponto.switchId)
      : undefined;
    return {
      titulo: ponto.nome,
      linhas: [
        ["Tipo", "Ponto de rede"],
        ["Local", local ? `${local.nome} · ${local.andar}` : "Não Atribuído"],
        ["Categoria", ponto.categoria],
        ["Status", ponto.status],
        ["Patch panel", patch && ponto.portaPP !== null ? `${patch.nome} · porta ${ponto.portaPP}` : "Não informado"],
        ["Switch", sw && ponto.portaSW !== null ? `${sw.nome} · porta ${ponto.portaSW}` : "Não informado"],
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
            <span>
              {editandoLayout
                ? "Modo de edição · altere apenas a organização visual, não os cadastros"
                : "Modo de visualização · relações vindas dos cadastros do banco de dados"}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {editandoLayout ? (
              <>
                <Button variant="outline" size="sm" onClick={desfazer} disabled={!historico.anteriores.length}>
                  <Undo2 size={15} /> Desfazer
                </Button>
                <Button variant="outline" size="sm" onClick={refazer} disabled={!historico.futuras.length}>
                  <Redo2 size={15} /> Refazer
                </Button>
                <Button size="sm" onClick={() => void salvarLayout()} disabled={salvandoLayout}>
                  <Save size={15} /> {salvandoLayout ? "Salvando..." : "Salvar posições"}
                </Button>
                <Button variant="outline" size="sm" onClick={cancelarEdicaoLayout} disabled={salvandoLayout}>
                  Cancelar edição
                </Button>
              </>
            ) : (
              <>
                {podeEditar && (
                  <Button variant="outline" size="sm" onClick={iniciarEdicaoLayout}>
                    <Pencil size={15} /> Editar organização
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={atualizar} disabled={carregando}>
                  Atualizar dados
                </Button>
              </>
            )}
          </div>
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
                onInit={(instancia) => {
                  ajustarFocoRef.current = (nos) => {
                    void instancia.fitView({ nodes: nos, padding: 0.25, duration: 350 });
                  };
                }}
                nodes={nodes}
                edges={edges}
                nodeTypes={tiposDeNo}
                fitView
                fitViewOptions={{ padding: 0.2 }}
                nodesDraggable={editandoLayout}
                nodesConnectable={false}
                elementsSelectable={false}
                onNodesChange={alterarPosicoes}
                onNodeDragStart={(_evento, node) => {
                  posicoesAntesArraste.current = { posicoes: capturarPosicoesAtuais(), nodePosition: node.position };
                }}
                onNodeDragStop={concluirArraste}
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
                      case "dispositivo": return "#059669";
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
            <h2 className="mb-1 font-medium text-foreground">Conexões documentadas</h2>
            Dispositivos sem ponto associado aparecem vinculados apenas ao local cadastrado, sem uma ligação física presumida.
            Administradores da Rede e Técnicos da Rede podem reorganizar visualmente os elementos sem alterar os cadastros oficiais.
          </div>
        )}
      </div>
    </div>
  );
}

export default Topologia;
