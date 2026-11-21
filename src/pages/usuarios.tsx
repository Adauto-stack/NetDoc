import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { LoaderCircle, Search, Shield, UserPlus, UserRound, UserRoundCog, UserRoundX } from "lucide-react";
import Layout from "../components/layout";
import { Button } from "@/components/ui/button";
import { ROTULOS_CARGO, type Cargo } from "../components/authcontext";
import { useAuth } from "../components/useauth";

interface RegistroUsuario {
  id: string;
  nome: string;
  email: string;
  cargo: Cargo;
  criadoEm: string;
}

const nomesCargo: Record<Cargo, string> = {
  ...ROTULOS_CARGO,
};

const nomesCargosPlural: Record<Cargo, string> = {
  administrador: "Administradores da Rede",
  gerente: "Técnicos da Rede",
  visualizador: "Visualizadores",
};

async function requisicao<T>(path: string, init?: RequestInit): Promise<T> {
  const caminho = path === "/" ? "" : path;
  const response = await fetch(`/api/usuarios${caminho}`, {
    ...init,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (response.status === 204) return undefined as T;
  const texto = await response.text();
  let body: { data?: T; mensagem?: string } = {};
  if (texto) {
    try {
      body = JSON.parse(texto) as { data?: T; mensagem?: string };
    } catch {
      const tipo = response.headers.get("content-type") ?? "desconhecido";
      throw new Error(
        `O servidor de usuários respondeu em formato inválido (HTTP ${response.status}, ${tipo}). Verifique o deploy da API no Render.`,
      );
    }
  }
  if (!response.ok) throw new Error(body.mensagem ?? "Não foi possível concluir a operação.");
  if (body.data === undefined) throw new Error("A resposta do servidor não contém a lista de usuários.");
  return body.data as T;
}

export default function Usuarios() {
  const { usuario } = useAuth();
  const [usuarios, setUsuarios] = useState<RegistroUsuario[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [termo, setTermo] = useState("");
  const [filtroCargo, setFiltroCargo] = useState<Cargo | "todos">("todos");
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [cargo, setCargo] = useState<Cargo>("visualizador");

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      setUsuarios(await requisicao<RegistroUsuario[]>("/"));
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar usuários.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    let ativo = true;
    requisicao<RegistroUsuario[]>("/")
      .then((data) => { if (ativo) setUsuarios(data); })
      .catch((error: unknown) => {
        if (ativo) setErro(error instanceof Error ? error.message : "Não foi possível carregar usuários.");
      })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);

  const filtrados = useMemo(() => {
    const busca = termo.trim().toLocaleLowerCase();
    return usuarios.filter((item) =>
      (filtroCargo === "todos" || item.cargo === filtroCargo)
      && (!busca || item.nome.toLocaleLowerCase().includes(busca) || item.email.toLocaleLowerCase().includes(busca)),
    );
  }, [usuarios, termo, filtroCargo]);

  async function criar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await requisicao("/", { method: "POST", body: JSON.stringify({ nome, email, senha, confirmarSenha, cargo }) });
      setNome("");
      setEmail("");
      setSenha("");
      setConfirmarSenha("");
      setCargo("visualizador");
      setMostrarFormulario(false);
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível criar a conta.");
    } finally {
      setEnviando(false);
    }
  }

  async function alterarCargo(alvo: RegistroUsuario, novoCargo: Cargo) {
    setErro(null);
    try {
      await requisicao(`/${encodeURIComponent(alvo.id)}/cargo`, {
        method: "PATCH",
        body: JSON.stringify({ cargo: novoCargo }),
      });
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível alterar o cargo.");
    }
  }

  async function excluir(alvo: RegistroUsuario) {
    if (!window.confirm(`Excluir a conta de ${alvo.nome}? A pessoa perderá o acesso ao NetDocs.`)) return;
    setErro(null);
    try {
      await requisicao(`/${encodeURIComponent(alvo.id)}`, { method: "DELETE" });
      await carregar();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível excluir a conta.");
    }
  }

  const podeGerenciar = usuario?.cargo === "administrador";

  return (
    <div>
      <Layout Titulo="Usuários" descricao="Contas, cargos e permissões de acesso ao NetDocs" />
      <section className="space-y-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {podeGerenciar ? "Apenas Administradores da Rede podem gerenciar contas e cargos." : "Você pode consultar a lista de usuários."}
          </p>
          {podeGerenciar && (
            <Button onClick={() => setMostrarFormulario((visivel) => !visivel)}>
              <UserPlus size={16} /> Criar conta
            </Button>
          )}
        </div>

        {mostrarFormulario && podeGerenciar && (
          <form onSubmit={criar} className="grid gap-4 rounded-xl border bg-card p-4 md:grid-cols-2 lg:grid-cols-3 md:items-end">
            <label className="space-y-1.5 text-sm font-medium">
              Nome
              <input required value={nome} onChange={(event) => setNome(event.target.value)} className="h-10 w-full rounded-lg border border-input bg-background px-3 font-normal" />
            </label>
            <label className="space-y-1.5 text-sm font-medium">
              E-mail
              <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="h-10 w-full rounded-lg border border-input bg-background px-3 font-normal" />
            </label>
            <label className="space-y-1.5 text-sm font-medium">
              Senha inicial
              <input required type="password" minLength={8} autoComplete="new-password" value={senha} onChange={(event) => setSenha(event.target.value)} className="h-10 w-full rounded-lg border border-input bg-background px-3 font-normal" />
            </label>
            <label className="space-y-1.5 text-sm font-medium">
              Confirmar senha
              <input required type="password" minLength={8} autoComplete="new-password" value={confirmarSenha} onChange={(event) => setConfirmarSenha(event.target.value)} className="h-10 w-full rounded-lg border border-input bg-background px-3 font-normal" />
            </label>
            <label className="space-y-1.5 text-sm font-medium">
              Cargo inicial
              <select value={cargo} onChange={(event) => setCargo(event.target.value as Cargo)} className="h-10 w-full rounded-lg border border-input bg-background px-3 font-normal">
                <option value="visualizador">Visualizador</option>
                <option value="gerente">{ROTULOS_CARGO.gerente}</option>
                <option value="administrador">{ROTULOS_CARGO.administrador}</option>
              </select>
            </label>
            <Button type="submit" disabled={enviando} className="h-10">
              {enviando ? <LoaderCircle className="animate-spin" size={16} /> : "Criar conta"}
            </Button>
            <p className="text-xs text-muted-foreground md:col-span-2 lg:col-span-3">A pessoa poderá entrar usando a senha inicial. Compartilhe a senha por um canal seguro.</p>
          </form>
        )}

        <div className="flex flex-wrap gap-3">
          <label className="relative min-w-60 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input value={termo} onChange={(event) => setTermo(event.target.value)} placeholder="Filtrar por nome ou e-mail" className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm" />
          </label>
          <select aria-label="Filtrar por cargo" value={filtroCargo} onChange={(event) => setFiltroCargo(event.target.value as Cargo | "todos")} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">
            <option value="todos">Todos os cargos</option>
            <option value="administrador">{nomesCargosPlural.administrador}</option>
            <option value="gerente">{nomesCargosPlural.gerente}</option>
            <option value="visualizador">Visualizadores</option>
          </select>
        </div>

        {erro && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">{erro}</p>}
        {carregando ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle size={16} className="animate-spin" /> Carregando usuários...</p>
        ) : filtrados.length === 0 ? (
          <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Nenhum usuário encontrado.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr><th className="px-4 py-3">Usuário</th><th className="px-4 py-3">E-mail</th><th className="px-4 py-3">Cargo</th>{podeGerenciar && <th className="px-4 py-3 text-right">Ações</th>}</tr>
              </thead>
              <tbody className="divide-y">
                {filtrados.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">{item.nome}{item.id === usuario?.id && <span className="ml-2 text-xs text-muted-foreground">(você)</span>}</td>
                    <td className="px-4 py-3 text-muted-foreground">{item.email}</td>
                    <td className="px-4 py-3"><span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs"><Shield size={13} />{nomesCargo[item.cargo]}</span></td>
                    {podeGerenciar && (
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          {item.id !== usuario?.id && (
                            <select aria-label={`Alterar cargo de ${item.nome}`} value={item.cargo} onChange={(event) => void alterarCargo(item, event.target.value as Cargo)} className="h-8 rounded-md border border-input bg-background px-2 text-xs">
                              <option value="visualizador">Visualizador</option>
                              <option value="gerente">{ROTULOS_CARGO.gerente}</option>
                              <option value="administrador">{ROTULOS_CARGO.administrador}</option>
                            </select>
                          )}
                          {item.id !== usuario?.id && (
                            <Button variant="ghost" size="icon" aria-label={`Excluir ${item.nome}`} onClick={() => void excluir(item)}>
                              <UserRoundX size={16} />
                            </Button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <UserRound size={15} /> Técnicos da Rede podem consultar usuários, mas não podem gerenciar contas.
          <UserRoundCog size={15} className="ml-2" /> Administradores da Rede podem enviar convites, alterar cargos e excluir outras contas.
        </div>
      </section>
    </div>
  );
}
