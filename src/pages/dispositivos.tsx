import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Cable, Laptop, Pencil, Plus, Router, Save, Trash2, X } from "lucide-react";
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

interface FormularioDispositivo {
  identificacao: string;
  categoria: CategoriaDispositivo;
  tipo: string;
  localId: string;
  pontoId: string;
  status: string;
}

const FORMULARIO_VAZIO: FormularioDispositivo = {
  identificacao: "",
  categoria: "final",
  tipo: TIPOS.final[0],
  localId: "",
  pontoId: "",
  status: STATUS[0],
};

function Dispositivos() {
  const { usuario } = useAuth();
  const podeEditar = usuario?.cargo === "administrador" || usuario?.cargo === "gerente";
  const { locais, pontos, switches } = useEquipamentos();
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
    setFormulario({ ...FORMULARIO_VAZIO, localId: locais[0]?.id ?? "" });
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
      localId: dispositivo.localId,
      pontoId: dispositivo.pontoId ?? "",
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
        status: formulario.status,
      }, editandoId ?? undefined);
      await carregar();
      cancelarEdicao();
      setSucesso(editandoId ? "Dispositivo atualizado." : "Dispositivo cadastrado.");
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível salvar o dispositivo.");
    } finally {
      setSalvando(false);
    }
  }

  async function remover(dispositivo: DispositivoRegistro) {
    if (!window.confirm(`Excluir ${dispositivo.identificacao}? Esta ação não pode ser desfeita.`)) return;
    setErro(null);
    setSucesso(null);
    try {
      await excluirDispositivo(dispositivo.id);
      await carregar();
      setSucesso("Dispositivo excluído.");
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível excluir o dispositivo.");
    }
  }

  const dispositivosFiltrados = filtro === "todos"
    ? dispositivos
    : dispositivos.filter((item) => item.categoria === filtro);
  const pontosDoLocal = pontos.filter((ponto) => ponto.localId === formulario.localId);

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <CardHeader className="flex flex-row items-start justify-between gap-4 p-0">
          <div>
            <CardTitle>Dispositivos da rede</CardTitle>
            <CardDescription className="mt-1">
              Cadastre computadores, impressoras, servidores, access points e roteadores usando os locais e pontos já documentados.
            </CardDescription>
          </div>
          {podeEditar && (
            <Button type="button" size="sm" onClick={iniciarCadastro}>
              <Plus size={16} /> Adicionar dispositivo
            </Button>
          )}
        </CardHeader>
        <CardContent className="mt-4 rounded-lg border border-blue-500/20 bg-blue-500/5 p-3 text-sm text-muted-foreground">
          A gestão de endereços IP, leases, reservas e exclusões DHCP ficará para uma etapa futura, quando houver um servidor DHCP definido.
        </CardContent>
      </Card>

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
                    setFormulario((atual) => ({ ...atual, categoria, tipo: TIPOS[categoria][0] }));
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
                  onChange={(event) => setFormulario((atual) => ({ ...atual, tipo: event.target.value }))}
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

              <label className="space-y-1.5 text-sm">
                <span>Local</span>
                <select
                  required
                  className={CLASSE_CAMPO}
                  value={formulario.localId}
                  onChange={(event) => setFormulario((atual) => ({ ...atual, localId: event.target.value, pontoId: "" }))}
                >
                  <option value="">Selecione um local</option>
                  {locais.map((local) => <option key={local.id} value={local.id}>{local.nome} · {local.bloco}</option>)}
                </select>
              </label>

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
                        {ponto.id} · {sw?.nome ?? "Switch não informado"} · porta {ponto.portaSW}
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

              {locais.length === 0 && (
                <p className="text-sm text-amber-700 sm:col-span-2">Cadastre um local em Configurações → Infraestrutura antes de adicionar dispositivos.</p>
              )}
              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit" disabled={salvando || locais.length === 0}>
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
                  <th className="py-3 pr-4 font-medium">Ponto de rede</th>
                  <th className="py-3 pr-4 font-medium">Porta do switch</th>
                  <th className="py-3 pr-4 font-medium">Status</th>
                  {podeEditar && <th className="py-3 font-medium" aria-label="Ações" />}
                </tr>
              </thead>
              <tbody>
                {dispositivosFiltrados.map((dispositivo) => (
                  <tr key={dispositivo.id} className="border-b last:border-0 hover:bg-muted/40">
                    <td className="py-3 pr-4">
                      <span className="flex items-center gap-2 font-medium">
                        {dispositivo.categoria === "rede" ? <Router size={15} className="text-cyan-600" /> : <Laptop size={15} className="text-blue-600" />}
                        {dispositivo.identificacao}
                      </span>
                    </td>
                    <td className="py-3 pr-4">{dispositivo.tipo}</td>
                    <td className="py-3 pr-4">{locais.find((local) => local.id === dispositivo.localId)?.nome ?? "Não informado"}</td>
                    <td className="py-3 pr-4">{dispositivo.pontoNome ?? "Não associado"}</td>
                    <td className="py-3 pr-4">
                      {dispositivo.switchNome && dispositivo.portaSW != null
                        ? `${dispositivo.switchNome} · porta ${dispositivo.portaSW}`
                        : "Não documentada"}
                    </td>
                    <td className="py-3 pr-4">{dispositivo.status}</td>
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
                    <td colSpan={podeEditar ? 7 : 6} className="py-8 text-center text-muted-foreground">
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
