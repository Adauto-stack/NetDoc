import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Cable, Laptop, Pencil, Plus, Router, Save, Server, Trash2, X } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "../components/useauth";
import { useEquipamentos } from "../components/equipamentoscontexto";
import {
  excluirDispositivo,
  listarDispositivos,
  salvarDispositivo,
  type DispositivoRegistro,
} from "../components/infraestruturaservice";

type CategoriaDispositivo = DispositivoRegistro["categoria"];
type FiltroDispositivo = "todos" | CategoriaDispositivo;

const TIPOS: Record<CategoriaDispositivo, string[]> = {
  final: ["Computador", "Impressora", "Servidor", "Outro"],
  rede: ["Access Point", "Roteador", "Outro"],
};
const STATUS = ["Ativo", "Inativo", "Manutenção"];
const CLASSE_CAMPO = "w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

function podeSerInstaladoEmRack(categoria: CategoriaDispositivo, tipo: string) {
  return (categoria === "final" && tipo === "Servidor") ||
    (categoria === "rede" && tipo === "Roteador");
}

interface FormularioDispositivo {
  identificacao: string;
  categoria: CategoriaDispositivo;
  tipo: string;
  localId: string;
  pontoId: string;
  rackId: string;
  rackPosicaoU: string;
  alturaU: string;
  status: string;
}

const FORMULARIO_VAZIO: FormularioDispositivo = {
  identificacao: "",
  categoria: "final",
  tipo: TIPOS.final[0],
  localId: "",
  pontoId: "",
  rackId: "",
  rackPosicaoU: "",
  alturaU: "1",
  status: STATUS[0],
};

function Dispositivos() {
  const { usuario } = useAuth();
  const podeEditar = usuario?.cargo === "administrador" || usuario?.cargo === "gerente";
  const { locais, pontos, switches, racks, recarregar } = useEquipamentos();
  const locaisAtivos = locais.filter((local) => local.ativo !== false);
  const [dispositivos, setDispositivos] = useState<DispositivoRegistro[]>([]);
  const [filtro, setFiltro] = useState<FiltroDispositivo>("todos");
  const [formulario, setFormulario] = useState<FormularioDispositivo>(FORMULARIO_VAZIO);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      setDispositivos(await listarDispositivos());
      setErro(null);
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : "Não foi possível carregar os dispositivos.";
      setErro(mensagem);
      throw new Error(mensagem, { cause: error });
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    let ativo = true;
    listarDispositivos()
      .then((resultado) => {
        if (ativo) {
          setDispositivos(resultado);
          setErro(null);
        }
      })
      .catch((error: unknown) => {
        if (ativo) setErro(error instanceof Error ? error.message : "Não foi possível carregar os dispositivos.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  function iniciarCadastro() {
    setFormulario({ ...FORMULARIO_VAZIO, localId: locaisAtivos[0]?.id ?? "" });
    setEditandoId(null);
    setMostrarFormulario(true);
    setErro(null);
    setSucesso(null);
  }

  function iniciarEdicao(dispositivo: DispositivoRegistro) {
    setFormulario({
      identificacao: dispositivo.identificacao,
      categoria: dispositivo.categoria,
      tipo: dispositivo.tipo,
      localId: dispositivo.localId ?? "",
      pontoId: dispositivo.pontoId ?? "",
      rackId: dispositivo.rackId ?? "",
      rackPosicaoU: dispositivo.rackPosicaoU == null ? "" : String(dispositivo.rackPosicaoU),
      alturaU: String(dispositivo.alturaU),
      status: dispositivo.status,
    });
    setEditandoId(dispositivo.id);
    setMostrarFormulario(true);
    setErro(null);
    setSucesso(null);
  }

  function cancelarEdicao() {
    setMostrarFormulario(false);
    setEditandoId(null);
    setFormulario(FORMULARIO_VAZIO);
  }

  async function enviarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSalvando(true);
    setErro(null);
    setSucesso(null);
    try {
      await salvarDispositivo({
        identificacao: formulario.identificacao.trim(),
        categoria: formulario.categoria,
        tipo: formulario.tipo,
        localId: formulario.localId,
        pontoId: formulario.pontoId || null,
        rackId: formulario.rackId || null,
        rackPosicaoU: formulario.rackPosicaoU ? Number(formulario.rackPosicaoU) : null,
        alturaU: Number(formulario.alturaU),
        status: formulario.status,
      }, editandoId ?? undefined);
      await Promise.all([carregar(), recarregar()]);
      cancelarEdicao();
      setSucesso(editandoId ? "Dispositivo atualizado." : "Dispositivo cadastrado.");
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível salvar o dispositivo.");
    } finally {
      setSalvando(false);
    }
  }

  async function remover(dispositivo: DispositivoRegistro) {
    if (!window.confirm(`Excluir ${dispositivo.identificacao}? Essa ação ficará registrada e poderá ser desfeita no Histórico.`)) return;
    setErro(null);
    setSucesso(null);
    try {
      await excluirDispositivo(dispositivo.id);
      await Promise.all([carregar(), recarregar()]);
      setSucesso("Dispositivo excluído.");
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível excluir o dispositivo.");
    }
  }

  const dispositivosFiltrados = filtro === "todos"
    ? dispositivos
    : dispositivos.filter((item) => item.categoria === filtro);
  const ehServidor = formulario.categoria === "final" && formulario.tipo === "Servidor";
  const podeAssociarRack = podeSerInstaladoEmRack(formulario.categoria, formulario.tipo);
  const exibeAlturaRack = ehServidor || (formulario.tipo === "Roteador" && Boolean(formulario.rackId));
  const rackSelecionado = racks.find((rack) => rack.id === formulario.rackId);
  const capacidadeRack = rackSelecionado?.tamanhoU ?? 48;
  const pontosDoLocal = pontos.filter((ponto) => ponto.localId === formulario.localId && ponto.ativo !== false);

  return (
    <div className="space-y-5">
      {erro && <p role="alert" className="rounded-md border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600">{erro}</p>}
      {sucesso && <p role="status" className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700">{sucesso}</p>}

      {mostrarFormulario && podeEditar && (
        <Card className="p-5">
          <CardHeader className="p-0">
            <CardTitle>{editandoId ? "Editar dispositivo" : "Novo dispositivo"}</CardTitle>
          </CardHeader>
          <CardContent className="p-0 pt-4">
            <form onSubmit={(event) => void enviarFormulario(event)} className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm">
                <span>Categoria</span>
                <select
                  className={CLASSE_CAMPO}
                  value={formulario.categoria}
                  onChange={(event) => {
                    const categoria = event.target.value as CategoriaDispositivo;
                    setFormulario((atual) => ({
                      ...atual,
                      categoria,
                      tipo: TIPOS[categoria][0],
                      rackId: "",
                      rackPosicaoU: "",
                      alturaU: "1",
                    }));
                  }}
                >
                  <option value="final">Equipamento final</option>
                  <option value="rede">Dispositivo de rede</option>
                </select>
              </label>

              <label className="space-y-1.5 text-sm">
                <span>Tipo</span>
                <select
                  className={CLASSE_CAMPO}
                  value={formulario.tipo}
                  onChange={(event) => setFormulario((atual) => ({
                    ...atual,
                    tipo: event.target.value,
                    rackId: "",
                    rackPosicaoU: "",
                    alturaU: "1",
                  }))}
                >
                  {TIPOS[formulario.categoria].map((tipo) => <option key={tipo} value={tipo}>{tipo}</option>)}
                </select>
              </label>

              <label className="space-y-1.5 text-sm">
                <span>Identificação</span>
                <input
                  required
                  maxLength={120}
                  className={CLASSE_CAMPO}
                  placeholder="Ex.: PC-01"
                  value={formulario.identificacao}
                  onChange={(event) => setFormulario((atual) => ({ ...atual, identificacao: event.target.value }))}
                />
              </label>

              {podeAssociarRack && (
                <label className="space-y-1.5 text-sm">
                  <span>Rack (opcional)</span>
                  <select
                    className={CLASSE_CAMPO}
                    value={formulario.rackId}
                    onChange={(event) => {
                      const rackId = event.target.value;
                      const rack = racks.find((item) => item.id === rackId);
                      setFormulario((atual) => ({
                        ...atual,
                        rackId,
                        rackPosicaoU: "",
                        alturaU: String(Math.min(Number(atual.alturaU), rack?.tamanhoU ?? 48)),
                        localId: rack?.localId ?? "",
                        pontoId: "",
                      }));
                    }}
                  >
                    <option value="">Sem rack associado</option>
                    {racks
                      .filter((rack) => rack.ativo !== false || rack.id === formulario.rackId)
                      .map((rack) => (
                        <option key={rack.id} value={rack.id}>
                          {rack.nome} · {rack.tamanhoU}U · {locais.find((local) => local.id === rack.localId)?.nome ?? "Não Atribuído"}
                        </option>
                      ))}
                  </select>
                </label>
              )}

              {podeAssociarRack && formulario.rackId && (
                <label className="space-y-1.5 text-sm">
                  <span>Posição superior (U)</span>
                  <select
                    className={CLASSE_CAMPO}
                    value={formulario.rackPosicaoU}
                    onChange={(event) => setFormulario((atual) => ({ ...atual, rackPosicaoU: event.target.value }))}
                  >
                    <option value="">Sem posição definida</option>
                    {Array.from({ length: capacidadeRack }, (_, index) => capacidadeRack - index).map((unidade) => (
                      <option key={unidade} value={unidade}>U{unidade}</option>
                    ))}
                  </select>
                </label>
              )}

              {exibeAlturaRack && (
                <>
                  <label className="space-y-1.5 text-sm">
                    <span>Altura no rack (U)</span>
                    <select
                      className={CLASSE_CAMPO}
                      value={formulario.alturaU}
                      onChange={(event) => setFormulario((atual) => ({ ...atual, alturaU: event.target.value }))}
                    >
                      {Array.from({ length: capacidadeRack }, (_, index) => index + 1).map((unidade) => (
                        <option key={unidade} value={unidade}>{unidade}U</option>
                      ))}
                    </select>
                  </label>
                  <p className="text-xs text-muted-foreground sm:col-span-2">
                    Se associado a um rack, a posição indica a unidade superior ocupada. A altura deve caber no rack e não conflitar com outro equipamento.
                  </p>
                </>
              )}

              {(!podeAssociarRack || !formulario.rackId) ? (
                <label className="space-y-1.5 text-sm">
                  <span>Local</span>
                  <select
                    required
                    className={CLASSE_CAMPO}
                    value={formulario.localId}
                    onChange={(event) => setFormulario((atual) => ({ ...atual, localId: event.target.value, pontoId: "" }))}
                  >
                    <option value="">Selecione um local</option>
                    {locaisAtivos.map((local) => <option key={local.id} value={local.id}>{local.nome} · {local.andar}</option>)}
                  </select>
                </label>
              ) : (
                <div className="space-y-1.5 text-sm">
                  <span className="block">Local definido pelo rack</span>
                  <p className="rounded-md border border-input bg-muted/40 px-3 py-2">
                    {locais.find((local) => local.id === formulario.localId)?.nome ?? "Não Atribuído"}
                    {locais.find((local) => local.id === formulario.localId)?.andar
                      ? ` · ${locais.find((local) => local.id === formulario.localId)?.andar}`
                      : " · definido pelo rack"}
                  </p>
                </div>
              )}

              <label className="space-y-1.5 text-sm">
                <span>Ponto de rede conectado (opcional)</span>
                <select
                  className={CLASSE_CAMPO}
                  value={formulario.pontoId}
                  onChange={(event) => setFormulario((atual) => ({ ...atual, pontoId: event.target.value }))}
                >
                  <option value="">Sem ponto associado</option>
                  {pontosDoLocal.map((ponto) => {
                    const sw = switches.find((item) => item.id === ponto.switchId);
                    return (
                      <option key={ponto.dbId ?? ponto.id} value={ponto.dbId ?? ""} disabled={!ponto.dbId}>
                        {ponto.id} · {sw?.nome ?? "Switch não informado"} · porta {ponto.portaSW ?? "—"}
                      </option>
                    );
                  })}
                </select>
              </label>

              <label className="space-y-1.5 text-sm">
                <span>Status</span>
                <select
                  className={CLASSE_CAMPO}
                  value={formulario.status}
                  onChange={(event) => setFormulario((atual) => ({ ...atual, status: event.target.value }))}
                >
                  {STATUS.map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </label>

              {locaisAtivos.length === 0 && !(podeAssociarRack && formulario.rackId) && (
                <p className="text-sm text-amber-700 sm:col-span-2">Cadastre um local em Configurações → Infraestrutura antes de adicionar dispositivos.</p>
              )}
              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit" disabled={salvando || (locaisAtivos.length === 0 && !(podeAssociarRack && formulario.rackId))}>
                  <Save size={16} /> {salvando ? "Salvando..." : "Salvar"}
                </Button>
                <Button type="button" variant="outline" onClick={cancelarEdicao}>
                  <X size={16} /> Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="p-5">
        <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3 p-0">
          <div>
            <CardTitle>Inventário</CardTitle>
            <CardDescription>{dispositivosFiltrados.length} dispositivo(s)</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-2" aria-label="Filtrar dispositivos">
              {([
                ["todos", "Todos"],
                ["final", "Equipamentos finais"],
                ["rede", "Dispositivos de rede"],
              ] as const).map(([valor, rotulo]) => (
                <Button key={valor} type="button" size="sm" variant={filtro === valor ? "default" : "outline"} onClick={() => setFiltro(valor)}>
                  {rotulo}
                </Button>
              ))}
            </div>
            {podeEditar && (
              <Button type="button" size="sm" onClick={iniciarCadastro}>
                <Plus size={16} /> Adicionar dispositivo
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="overflow-x-auto p-0 pt-4">
          {carregando ? (
            <p role="status" className="py-6 text-center text-sm text-muted-foreground">Carregando dispositivos...</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                  <th className="py-3 pr-4 font-medium">Identificação</th>
                  <th className="py-3 pr-4 font-medium">Tipo</th>
                  <th className="py-3 pr-4 font-medium">Local</th>
                  <th className="py-3 pr-4 font-medium">Rack / U</th>
                  <th className="py-3 pr-4 font-medium">Ponto de rede</th>
                  <th className="py-3 pr-4 font-medium">Porta do switch</th>
                  <th className="py-3 pr-4 font-medium">Status</th>
                  {podeEditar && <th className="py-3 font-medium" aria-label="Ações" />}
                </tr>
              </thead>
              <tbody>
                {dispositivosFiltrados.map((dispositivo) => (
                  <tr key={dispositivo.id} className={`border-b last:border-0 hover:bg-muted/40 ${dispositivo.ativo === false ? "bg-muted/40 text-muted-foreground" : ""}`}>
                    <td className="py-3 pr-4">
                      <span className="flex items-center gap-2 font-medium">
                        {dispositivo.tipo === "Servidor"
                          ? <Server size={15} className="text-violet-600" />
                          : dispositivo.categoria === "rede"
                            ? <Router size={15} className="text-cyan-600" />
                            : <Laptop size={15} className="text-blue-600" />}
                        {dispositivo.identificacao}{dispositivo.ativo === false && <span className="text-xs font-normal text-muted-foreground">· Inativo</span>}
                      </span>
                    </td>
                    <td className="py-3 pr-4">{dispositivo.tipo}</td>
                    <td className="py-3 pr-4">{locais.find((local) => local.id === dispositivo.localId)?.nome ?? "Não Atribuído"}</td>
                    <td className="py-3 pr-4">
                      {dispositivo.rackNome
                        ? `${dispositivo.rackNome} · ${dispositivo.rackPosicaoU == null ? "Posição não definida" : `U${dispositivo.rackPosicaoU}`} · ${dispositivo.alturaU}U`
                        : podeSerInstaladoEmRack(dispositivo.categoria, dispositivo.tipo)
                          ? `Sem rack · ${dispositivo.alturaU}U`
                          : "Não associado"}
                    </td>
                    <td className="py-3 pr-4">{dispositivo.pontoNome ?? "Não associado"}</td>
                    <td className="py-3 pr-4">
                      {dispositivo.switchNome && dispositivo.portaSW != null
                        ? `${dispositivo.switchNome} · porta ${dispositivo.portaSW}`
                        : "Não documentada"}
                    </td>
                    <td className="py-3 pr-4">{dispositivo.ativo === false ? "Inativo" : dispositivo.status}</td>
                    {podeEditar && (
                      <td className="py-2">
                        <div className="flex justify-end gap-1">
                          <Button type="button" size="icon" variant="ghost" aria-label={`Editar ${dispositivo.identificacao}`} onClick={() => iniciarEdicao(dispositivo)}>
                            <Pencil size={15} />
                          </Button>
                          <Button type="button" size="icon" variant="ghost" aria-label={`Excluir ${dispositivo.identificacao}`} onClick={() => void remover(dispositivo)}>
                            <Trash2 size={15} />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {!dispositivosFiltrados.length && (
                  <tr>
                    <td colSpan={podeEditar ? 8 : 7} className="py-8 text-center text-muted-foreground">
                      <Cable className="mx-auto mb-2 size-5" />
                      Nenhum dispositivo cadastrado nesta categoria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default Dispositivos;
