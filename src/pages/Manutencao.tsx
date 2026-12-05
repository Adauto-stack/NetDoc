import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Layout from "../components/layout";
import { useAuth } from "../components/useauth";
import {
  criarOcorrenciaManutencao,
  iniciarOcorrenciaManutencao,
  listarAtivosManutencao,
  listarOcorrencias,
  listarResponsaveisManutencao,
  obterCatalogoManutencao,
  resolverOcorrenciaManutencao,
  type AtivoManutencao,
  type CatalogoManutencao,
  type ClassificacaoOcorrencia,
  type MotivoManutencao,
  type OcorrenciaManutencao,
  type PrioridadeOcorrencia,
  type ResponsavelManutencao,
  type StatusOcorrencia,
  type TipoAlvoManutencao,
} from "../components/manutencaoservice";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CAMPO = "w-full rounded-md border border-input bg-background px-3 py-2 text-sm";
const TIPOS: Array<{ value: TipoAlvoManutencao; label: string }> = [
  { value: "rack", label: "Rack" },
  { value: "switch", label: "Switch" },
  { value: "patch_panel", label: "Patch panel" },
  { value: "dispositivo", label: "Dispositivo" },
  { value: "ponto_rede", label: "Ponto de rede / cabeamento" },
];
const PRIORIDADES: Array<{ value: PrioridadeOcorrencia; label: string }> = [
  { value: "alta", label: "Alta" },
  { value: "media", label: "Média" },
  { value: "baixa", label: "Baixa" },
];
const CLASSIFICACOES: Array<{ value: ClassificacaoOcorrencia; label: string }> = [
  { value: "manutencao", label: "Manutenção" },
  { value: "risco", label: "Risco" },
  { value: "emergencia", label: "Emergência" },
];

interface FormularioOcorrencia {
  tipoAlvo: TipoAlvoManutencao;
  alvoId: string;
  motivoCodigo: string;
  outroMotivo: string;
  descricao: string;
  prioridade: PrioridadeOcorrencia;
  classificacao: ClassificacaoOcorrencia;
}

const FORMULARIO_INICIAL: FormularioOcorrencia = {
  tipoAlvo: "rack",
  alvoId: "",
  motivoCodigo: "",
  outroMotivo: "",
  descricao: "",
  prioridade: "media",
  classificacao: "manutencao",
};

function dataHoraBrasiliaInput() {
  const partes = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const valor = (tipo: string) => partes.find((parte) => parte.type === tipo)?.value ?? "";
  return `${valor("year")}-${valor("month")}-${valor("day")}T${valor("hour")}:${valor("minute")}`;
}

function paraIsoBrasilia(valor: string) {
  return new Date(`${valor}:00-03:00`).toISOString();
}

function dataBrasilia(valor: string | null) {
  if (!valor) return "Não informado";
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return "Não informado";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(data);
}

function rotuloTipo(tipo: TipoAlvoManutencao) {
  return TIPOS.find((item) => item.value === tipo)?.label ?? tipo;
}

function rotuloPrioridade(prioridade: PrioridadeOcorrencia) {
  return PRIORIDADES.find((item) => item.value === prioridade)?.label ?? prioridade;
}

function rotuloClassificacao(classificacao: ClassificacaoOcorrencia, status: OcorrenciaManutencao["status"]) {
  if (classificacao === "emergencia" && status === "resolvido") return "Emergência resolvida";
  return CLASSIFICACOES.find((item) => item.value === classificacao)?.label ?? classificacao;
}

function rotuloCargo(cargo: string) {
  if (cargo === "gerente") return "Técnico da Rede";
  if (cargo === "administrador") return "Administrador da Rede";
  return cargo === "sistema" ? "Sistema" : cargo;
}

function corClassificacao(classificacao: ClassificacaoOcorrencia) {
  if (classificacao === "emergencia") return "border-red-500/30 bg-red-500/10 text-red-600";
  if (classificacao === "risco") return "border-amber-500/30 bg-amber-500/10 text-amber-600";
  return "border-blue-500/30 bg-blue-500/10 text-blue-600";
}

function Manutencao() {
  const { usuario } = useAuth();
  const podeGerenciar = usuario?.cargo === "administrador" || usuario?.cargo === "gerente";
  const [ocorrencias, setOcorrencias] = useState<OcorrenciaManutencao[]>([]);
  const [ativos, setAtivos] = useState<AtivoManutencao[]>([]);
  const [responsaveis, setResponsaveis] = useState<ResponsavelManutencao[]>([]);
  const [catalogo, setCatalogo] = useState<CatalogoManutencao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [formulario, setFormulario] = useState(FORMULARIO_INICIAL);
  const [termo, setTermo] = useState("");
  const [filtroPrioridade, setFiltroPrioridade] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("");
  const [detalhesId, setDetalhesId] = useState<string | null>(null);
  const [iniciandoId, setIniciandoId] = useState<string | null>(null);
  const [responsavelId, setResponsavelId] = useState("");
  const [inicioEm, setInicioEm] = useState(dataHoraBrasiliaInput);
  const [resolvendoId, setResolvendoId] = useState<string | null>(null);
  const [solucao, setSolucao] = useState("");
  const [resolvidoEm, setResolvidoEm] = useState(dataHoraBrasiliaInput);
  const arrastadoId = useRef<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      const [lista, listaAtivos, listaResponsaveis, dadosCatalogo] = await Promise.all([
        listarOcorrencias(),
        listarAtivosManutencao(),
        listarResponsaveisManutencao(),
        obterCatalogoManutencao(),
      ]);
      setOcorrencias(lista);
      setAtivos(listaAtivos);
      setResponsaveis(listaResponsaveis);
      setCatalogo(dadosCatalogo);
      setErro(null);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar a manutenção.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    let ativo = true;
    Promise.all([
      listarOcorrencias(),
      listarAtivosManutencao(),
      listarResponsaveisManutencao(),
      obterCatalogoManutencao(),
    ])
      .then(([lista, listaAtivos, listaResponsaveis, dadosCatalogo]) => {
        if (!ativo) return;
        setOcorrencias(lista);
        setAtivos(listaAtivos);
        setResponsaveis(listaResponsaveis);
        setCatalogo(dadosCatalogo);
        setErro(null);
      })
      .catch((error: unknown) => {
        if (ativo) setErro(error instanceof Error ? error.message : "Não foi possível carregar a manutenção.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const ativoSelecionado = ativos.find((ativo) => ativo.tipo === formulario.tipoAlvo && ativo.id === formulario.alvoId);
  const motivos: MotivoManutencao[] = useMemo(() => {
    if (!catalogo || !ativoSelecionado) return [];
    const chave = ativoSelecionado.tipo === "dispositivo"
      ? ativoSelecionado.subtipo ?? ""
      : ativoSelecionado.tipo;
    return catalogo.motivos[chave] ?? [];
  }, [catalogo, ativoSelecionado]);

  const ocorrenciasFiltradas = useMemo(() => {
    const busca = termo.trim().toLocaleLowerCase("pt-BR");
    return ocorrencias.filter((ocorrencia) => {
      if (filtroPrioridade && ocorrencia.prioridade !== filtroPrioridade) return false;
      if (filtroTipo && ocorrencia.tipoAlvo !== filtroTipo) return false;
      if (!busca) return true;
      return [
        ocorrencia.codigo,
        ocorrencia.alvoNome,
        ocorrencia.motivo,
        ocorrencia.outroMotivo ?? "",
        ocorrencia.descricao,
        ocorrencia.localNome,
        ocorrencia.andar ?? "",
        ocorrencia.responsavelNome ?? "",
      ].some((campo) => campo.toLocaleLowerCase("pt-BR").includes(busca));
    });
  }, [ocorrencias, termo, filtroPrioridade, filtroTipo]);

  async function salvarOcorrencia(event: FormEvent) {
    event.preventDefault();
    setSalvando(true);
    setErro(null);
    setSucesso(null);
    try {
      await criarOcorrenciaManutencao(formulario);
      setFormulario(FORMULARIO_INICIAL);
      setMostrarFormulario(false);
      setSucesso("Ocorrência registrada.");
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível registrar a ocorrência.");
    } finally {
      setSalvando(false);
    }
  }

  async function iniciarAtendimento(id: string) {
    if (!responsavelId || !inicioEm) {
      setErro("Selecione o técnico responsável e informe quando o atendimento começou.");
      return;
    }
    setSalvando(true);
    setErro(null);
    try {
      await iniciarOcorrenciaManutencao(id, responsavelId, paraIsoBrasilia(inicioEm));
      setIniciandoId(null);
      setResponsavelId("");
      setSucesso("Atendimento iniciado.");
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível iniciar o atendimento.");
    } finally {
      setSalvando(false);
    }
  }

  async function concluirOcorrencia(id: string) {
    if (!solucao.trim() || !resolvidoEm) {
      setErro("Descreva como a falha foi resolvida e informe a data.");
      return;
    }
    setSalvando(true);
    setErro(null);
    try {
      await resolverOcorrenciaManutencao(id, solucao, paraIsoBrasilia(resolvidoEm));
      setResolvendoId(null);
      setSolucao("");
      setSucesso("Ocorrência resolvida e movida para o histórico de manutenção.");
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível resolver a ocorrência.");
    } finally {
      setSalvando(false);
    }
  }

  function renderDetalhes(ocorrencia: OcorrenciaManutencao) {
    return (
      <div className="mt-4 grid gap-3 border-t pt-4 text-sm sm:grid-cols-2">
        <p><span className="text-muted-foreground">Tipo:</span> {rotuloTipo(ocorrencia.tipoAlvo)}</p>
        <p><span className="text-muted-foreground">Classificação:</span> {rotuloClassificacao(ocorrencia.classificacao, ocorrencia.status)}</p>
        <p><span className="text-muted-foreground">Motivo:</span> {ocorrencia.outroMotivo ?? ocorrencia.motivo}</p>
        <p><span className="text-muted-foreground">Prioridade:</span> {rotuloPrioridade(ocorrencia.prioridade)}</p>
        <p><span className="text-muted-foreground">Local:</span> {ocorrencia.localNome}{ocorrencia.andar ? ` · ${ocorrencia.andar}` : ""}</p>
        <p><span className="text-muted-foreground">Registrada por:</span> {ocorrencia.criadoPorNome} · {rotuloCargo(ocorrencia.criadoPorCargo)}</p>
        <p><span className="text-muted-foreground">Criada em:</span> {dataBrasilia(ocorrencia.criadoEm)} (Brasília)</p>
        {ocorrencia.responsavelNome && <p><span className="text-muted-foreground">Responsável:</span> {ocorrencia.responsavelNome}</p>}
        {ocorrencia.inicioEm && <p><span className="text-muted-foreground">Início:</span> {dataBrasilia(ocorrencia.inicioEm)} (Brasília)</p>}
        {ocorrencia.solucao && <p className="sm:col-span-2"><span className="text-muted-foreground">Como foi resolvida:</span> {ocorrencia.solucao}</p>}
        {ocorrencia.resolvidoPorNome && <p><span className="text-muted-foreground">Resolvida por:</span> {ocorrencia.resolvidoPorNome}</p>}
        {ocorrencia.resolvidoEm && <p><span className="text-muted-foreground">Resolvida em:</span> {dataBrasilia(ocorrencia.resolvidoEm)} (Brasília)</p>}
        {ocorrencia.origem === "temperatura" && <p className="sm:col-span-2 text-muted-foreground">Gerada automaticamente pela temperatura cadastrada no rack.</p>}
      </div>
    );
  }

  function renderCard(ocorrencia: OcorrenciaManutencao) {
    const estaDetalhado = detalhesId === ocorrencia.id;
    return (
      <Card
        key={ocorrencia.id}
        draggable={podeGerenciar && ocorrencia.status === "ocorrencia"}
        onDragStart={(event) => {
          arrastadoId.current = ocorrencia.id;
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", ocorrencia.id);
        }}
        className="transition-colors"
      >
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-blue-600">{ocorrencia.codigo}</p>
              <h3 className="mt-1 font-medium">{ocorrencia.alvoNome} · {ocorrencia.motivo}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Local: {ocorrencia.localNome}{ocorrencia.andar ? ` · ${ocorrencia.andar}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className={`rounded-full border px-2.5 py-1 font-medium ${corClassificacao(ocorrencia.classificacao)}`}>
                {rotuloClassificacao(ocorrencia.classificacao, ocorrencia.status)}
              </span>
              <span className="rounded-full border px-2.5 py-1 font-medium">
                Prioridade {rotuloPrioridade(ocorrencia.prioridade).toLowerCase()}
              </span>
            </div>
          </div>
          <p className="whitespace-pre-wrap text-sm text-muted-foreground">{ocorrencia.descricao}</p>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setDetalhesId(estaDetalhado ? null : ocorrencia.id)}>
              {estaDetalhado ? "Ocultar informações" : "Informações"}
            </Button>
            {podeGerenciar && ocorrencia.status === "ocorrencia" && (
              <Button type="button" size="sm" onClick={() => {
                setIniciandoId(iniciandoId === ocorrencia.id ? null : ocorrencia.id);
                setInicioEm(dataHoraBrasiliaInput());
                setErro(null);
              }}>
                {iniciandoId === ocorrencia.id ? "Fechar início" : "Iniciar atendimento"}
              </Button>
            )}
            {podeGerenciar && ocorrencia.status === "em_andamento" && (
              <Button type="button" size="sm" onClick={() => {
                setResolvendoId(resolvendoId === ocorrencia.id ? null : ocorrencia.id);
                setResolvidoEm(dataHoraBrasiliaInput());
                setErro(null);
              }}>
                {resolvendoId === ocorrencia.id ? "Fechar resolução" : "Resolver"}
              </Button>
            )}
          </div>

          {estaDetalhado && renderDetalhes(ocorrencia)}

          {podeGerenciar && iniciandoId === ocorrencia.id && (
            <div className="grid gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={`responsavel-${ocorrencia.id}`}>Técnico responsável</Label>
                <select
                  id={`responsavel-${ocorrencia.id}`}
                  className={CAMPO}
                  value={responsavelId}
                  onChange={(event) => setResponsavelId(event.target.value)}
                  required
                >
                  <option value="">Selecione</option>
                  {responsaveis.map((responsavel) => (
                    <option key={responsavel.id} value={responsavel.id}>
                      {responsavel.nome} · {rotuloCargo(responsavel.cargo)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`inicio-${ocorrencia.id}`}>Quando começou</Label>
                <Input id={`inicio-${ocorrencia.id}`} type="datetime-local" value={inicioEm} onChange={(event) => setInicioEm(event.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <Button type="button" disabled={salvando} onClick={() => void iniciarAtendimento(ocorrencia.id)}>
                  {salvando ? "Salvando..." : "Confirmar início"}
                </Button>
              </div>
            </div>
          )}

          {podeGerenciar && resolvendoId === ocorrencia.id && (
            <div className="grid gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor={`solucao-${ocorrencia.id}`}>Como a falha foi resolvida</Label>
                <textarea
                  id={`solucao-${ocorrencia.id}`}
                  className={`${CAMPO} min-h-24`}
                  value={solucao}
                  onChange={(event) => setSolucao(event.target.value)}
                  maxLength={5000}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`resolvido-${ocorrencia.id}`}>Data de resolução</Label>
                <Input id={`resolvido-${ocorrencia.id}`} type="datetime-local" value={resolvidoEm} onChange={(event) => setResolvidoEm(event.target.value)} />
              </div>
              <div className="flex items-end">
                <Button type="button" disabled={salvando} onClick={() => void concluirOcorrencia(ocorrencia.id)}>
                  {salvando ? "Salvando..." : "Confirmar resolução"}
                </Button>
              </div>
            </div>
          )}

          {ocorrencia.status === "em_andamento" && (
            <p className="text-xs text-muted-foreground">
              Responsável: {ocorrencia.responsavelNome ?? "Não informado"} · Início: {dataBrasilia(ocorrencia.inicioEm)} (Brasília)
            </p>
          )}
          {ocorrencia.status === "resolvido" && (
            <p className="text-xs text-muted-foreground">
              Resolvida por {ocorrencia.resolvidoPorNome ?? "Não informado"} em {dataBrasilia(ocorrencia.resolvidoEm)} (Brasília)
            </p>
          )}
          {ocorrencia.status === "ocorrencia" && podeGerenciar && (
            <p className="text-xs text-muted-foreground">Arraste este card para Em andamento ou use “Iniciar atendimento”.</p>
          )}
        </CardContent>
      </Card>
    );
  }

  function renderSecao(status: StatusOcorrencia, titulo: string, descricao: string) {
    const itens = ocorrenciasFiltradas.filter((ocorrencia) => ocorrencia.status === status);
    return (
      <Card
        key={status}
        onDragOver={(event) => {
          if (status === "em_andamento" && podeGerenciar) event.preventDefault();
        }}
        onDrop={(event) => {
          if (status !== "em_andamento" || !podeGerenciar) return;
          event.preventDefault();
          const id = event.dataTransfer.getData("text/plain") || arrastadoId.current;
          const ocorrencia = ocorrencias.find((item) => item.id === id);
          if (ocorrencia?.status === "ocorrencia") {
            setIniciandoId(ocorrencia.id);
            setInicioEm(dataHoraBrasiliaInput());
            setErro(null);
          }
          arrastadoId.current = null;
        }}
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle>{titulo}</CardTitle>
              <CardDescription>{descricao}</CardDescription>
            </div>
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{itens.length}</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {itens.length ? itens.map(renderCard) : (
            <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
              Nenhuma ocorrência nesta área.
            </p>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div>
      <Layout Titulo="Manutenção" descricao="Acompanhe riscos, falhas e serviços da infraestrutura de rede" />
      <div className="space-y-5 p-5">
        {(erro || sucesso) && (
          <p role={erro ? "alert" : "status"} className={`rounded-lg border px-4 py-3 text-sm ${erro ? "border-red-500/30 bg-red-500/10 text-red-600" : "border-green-500/30 bg-green-500/10 text-green-700"}`}>
            {erro ?? sucesso}
          </p>
        )}

        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Painel de ocorrências</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Temperaturas a partir de 31 °C geram risco; acima de 35 °C geram emergência automaticamente.
              </p>
            </div>
            {podeGerenciar && (
              <Button type="button" onClick={() => {
                setMostrarFormulario(!mostrarFormulario);
                setErro(null);
                setSucesso(null);
              }}>
                {mostrarFormulario ? "Fechar formulário" : "Adicionar ocorrência"}
              </Button>
            )}
          </div>
        </Card>

        {mostrarFormulario && podeGerenciar && (
          <Card>
            <CardHeader>
              <CardTitle>Nova ocorrência</CardTitle>
              <CardDescription>Os dados do equipamento e do local são carregados do cadastro oficial.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="grid gap-4 md:grid-cols-2" onSubmit={(event) => void salvarOcorrencia(event)}>
                <div className="space-y-1.5">
                  <Label htmlFor="tipo-alvo">Tipo de elemento</Label>
                  <select
                    id="tipo-alvo"
                    className={CAMPO}
                    value={formulario.tipoAlvo}
                    onChange={(event) => setFormulario({ ...formulario, tipoAlvo: event.target.value as TipoAlvoManutencao, alvoId: "", motivoCodigo: "", outroMotivo: "" })}
                  >
                    {TIPOS.map((tipo) => <option key={tipo.value} value={tipo.value}>{tipo.label}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="alvo">Equipamento ou dispositivo</Label>
                  <select
                    id="alvo"
                    className={CAMPO}
                    value={formulario.alvoId}
                    onChange={(event) => setFormulario({ ...formulario, alvoId: event.target.value, motivoCodigo: "", outroMotivo: "" })}
                    required
                  >
                    <option value="">Selecione</option>
                    {ativos.filter((ativo) => ativo.tipo === formulario.tipoAlvo).map((ativo) => (
                      <option key={ativo.id} value={ativo.id}>
                        {ativo.nome} · {ativo.local}{ativo.andar ? ` (${ativo.andar})` : ""}
                      </option>
                    ))}
                  </select>
                  {ativoSelecionado && <p className="text-xs text-muted-foreground">Local: {ativoSelecionado.local}{ativoSelecionado.andar ? ` · ${ativoSelecionado.andar}` : ""}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="motivo">Motivo da falha</Label>
                  <select
                    id="motivo"
                    className={CAMPO}
                    value={formulario.motivoCodigo}
                    onChange={(event) => setFormulario({ ...formulario, motivoCodigo: event.target.value, outroMotivo: "" })}
                    required
                  >
                    <option value="">Selecione</option>
                    {motivos.map((motivo) => <option key={motivo.codigo} value={motivo.codigo}>{motivo.descricao}</option>)}
                    {ativoSelecionado && <option value="OUTRO">Outro motivo</option>}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="classificacao">Classificação</Label>
                  <select
                    id="classificacao"
                    className={CAMPO}
                    value={formulario.classificacao}
                    onChange={(event) => setFormulario({ ...formulario, classificacao: event.target.value as ClassificacaoOcorrencia })}
                  >
                    {CLASSIFICACOES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </div>
                {formulario.motivoCodigo === "OUTRO" && (
                  <div className="space-y-1.5 md:col-span-2">
                    <Label htmlFor="outro-motivo">Descreva o outro motivo</Label>
                    <Input id="outro-motivo" value={formulario.outroMotivo} onChange={(event) => setFormulario({ ...formulario, outroMotivo: event.target.value })} maxLength={250} required />
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="prioridade">Prioridade</Label>
                  <select
                    id="prioridade"
                    className={CAMPO}
                    value={formulario.prioridade}
                    onChange={(event) => setFormulario({ ...formulario, prioridade: event.target.value as PrioridadeOcorrencia })}
                  >
                    {PRIORIDADES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="descricao">Descrição da falha</Label>
                  <textarea
                    id="descricao"
                    className={`${CAMPO} min-h-28`}
                    value={formulario.descricao}
                    onChange={(event) => setFormulario({ ...formulario, descricao: event.target.value })}
                    maxLength={5000}
                    required
                  />
                </div>
                <div className="flex gap-2 md:col-span-2">
                  <Button type="submit" disabled={salvando || !ativoSelecionado}>
                    {salvando ? "Salvando..." : "Registrar ocorrência"}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setMostrarFormulario(false)}>Cancelar</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <Card className="p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <Label htmlFor="busca-ocorrencia" className="sr-only">Pesquisar ocorrências</Label>
              <Input id="busca-ocorrencia" value={termo} onChange={(event) => setTermo(event.target.value)} placeholder="Buscar por código, equipamento ou descrição" />
            </div>
            <div>
              <Label htmlFor="filtro-prioridade" className="sr-only">Filtrar por prioridade</Label>
              <select id="filtro-prioridade" className={CAMPO} value={filtroPrioridade} onChange={(event) => setFiltroPrioridade(event.target.value)}>
                <option value="">Todas as prioridades</option>
                {PRIORIDADES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
            <div>
              <Label htmlFor="filtro-tipo" className="sr-only">Filtrar por tipo</Label>
              <select id="filtro-tipo" className={CAMPO} value={filtroTipo} onChange={(event) => setFiltroTipo(event.target.value)}>
                <option value="">Todos os tipos</option>
                {TIPOS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
          </div>
        </Card>

        {carregando ? (
          <p role="status" className="text-sm text-muted-foreground">Carregando ocorrências...</p>
        ) : (
          <div className="space-y-5">
            {renderSecao("ocorrencia", "Ocorrências", "Novas falhas e riscos que ainda não estão em atendimento.")}
            {renderSecao("em_andamento", "Em andamento", "Atendimentos com técnico responsável e início registrado.")}
            {renderSecao("resolvido", "Histórico de manutenção", "Ocorrências concluídas, com a solução e a data registradas.")}
          </div>
        )}
      </div>
    </div>
  );
}

export default Manutencao;
