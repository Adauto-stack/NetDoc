import { useEffect, useState, type FormEvent } from "react";
import { Cable, Eye, EyeOff, LoaderCircle, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "../components/useauth";

type Modo = "login" | "cadastro" | "codigo" | "recuperacao" | "nova-senha";

export default function Acesso() {
  const {
    iniciarLogin,
    iniciarCadastro,
    solicitarRecuperacao,
    redefinirSenha,
    verificarCodigo,
    contaLembrada,
    limparContaLembrada,
  } = useAuth();
  const [modo, setModo] = useState<Modo>("login");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState(contaLembrada?.email ?? "");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [codigo, setCodigo] = useState("");
  const [fluxo, setFluxo] = useState<"login" | "cadastro">("login");
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [sessaoExpirada, setSessaoExpirada] = useState(false);

  useEffect(() => {
    if (!contaLembrada) return;
    const atualizarExpiracao = () => {
      setSessaoExpirada(Date.now() - contaLembrada.ultimaAtividade >= 14 * 24 * 60 * 60 * 1000);
    };
    const inicializacao = window.setTimeout(atualizarExpiracao, 0);
    const intervalo = window.setInterval(atualizarExpiracao, 60_000);
    return () => {
      window.clearTimeout(inicializacao);
      window.clearInterval(intervalo);
    };
  }, [contaLembrada]);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro(null);
    setMensagem(null);
    setEnviando(true);
    try {
      if (modo === "cadastro") {
        if (senha !== confirmarSenha) throw new Error("As senhas não coincidem.");
        await iniciarCadastro({ nome, email, senha, confirmarSenha });
        setFluxo("cadastro");
        setCodigo("");
        setMensagem("Cadastro iniciado. Digite o código de oito dígitos enviado para seu e-mail.");
        setModo("codigo");
      } else if (modo === "login") {
        await iniciarLogin(email, senha);
        return;
      } else {
        await solicitarRecuperacao(email);
        setCodigo("");
        setMensagem("Se este e-mail estiver cadastrado, você receberá um código de recuperação.");
        setModo("nova-senha");
      }
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível continuar.");
    } finally {
      setEnviando(false);
    }
  }

  async function confirmarCodigo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await verificarCodigo(email, codigo, fluxo);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível verificar o código.");
    } finally {
      setEnviando(false);
    }
  }

  async function confirmarNovaSenha(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro(null);
    setMensagem(null);
    setEnviando(true);
    try {
      if (senha !== confirmarSenha) throw new Error("As senhas não coincidem.");
      await redefinirSenha(email, codigo, senha, confirmarSenha);
      setModo("login");
      setSenha("");
      setConfirmarSenha("");
      setCodigo("");
      setMensagem("Senha redefinida. Entre com sua nova senha.");
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível redefinir a senha.");
    } finally {
      setEnviando(false);
    }
  }

  function voltarAoLogin() {
    setModo("login");
    setCodigo("");
    setSenha("");
    setConfirmarSenha("");
    setErro(null);
    setMensagem(null);
  }

  const campoSenha = (label: string, valor: string, definir: (value: string) => void) => (
    <label className="block space-y-1.5 text-sm font-medium">
      {label}
      <span className="relative block">
        <input
          type={mostrarSenha ? "text" : "password"}
          autoComplete={modo === "login" ? "current-password" : "new-password"}
          minLength={8}
          required
          value={valor}
          onChange={(event) => definir(event.target.value)}
          className="h-11 w-full rounded-lg border border-input bg-background px-3 pr-11 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        />
        <button
          type="button"
          onClick={() => setMostrarSenha((mostrar) => !mostrar)}
          aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
          className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground"
        >
          {mostrarSenha ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </span>
    </label>
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <section className="w-full max-w-md rounded-2xl border bg-card p-7 shadow-xl">
        <div className="mb-7 flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Cable size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold">NetDocs</h1>
            <p className="text-xs text-muted-foreground">E.E.E.P Rita Aguiar Barbosa</p>
          </div>
        </div>

        {modo === "login" && contaLembrada && (
          <div className="mb-5 rounded-xl border border-blue-500/30 bg-blue-500/5 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold">{contaLembrada.nome}</p>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">{contaLembrada.email}</p>
                {sessaoExpirada ? (
                  <p className="mt-2 text-xs font-medium text-amber-600">Sessão expirada por inatividade. Digite sua senha para entrar novamente.</p>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">Conta lembrada neste navegador.</p>
                )}
              </div>
              <button
                type="button"
                className="shrink-0 text-xs font-medium text-blue-600 hover:underline"
                onClick={() => {
                  limparContaLembrada();
                  setEmail("");
                  setSenha("");
                  setErro(null);
                  setMensagem(null);
                }}
              >
                Trocar conta
              </button>
            </div>
          </div>
        )}

        {modo === "codigo" ? (
          <>
            <MailCheck className="mb-3 text-blue-500" size={28} />
            <h2 className="text-xl font-semibold">Verifique seu e-mail</h2>
            <p className="mt-1 text-sm text-muted-foreground">{mensagem} <span className="font-medium text-foreground">{email}</span></p>
            <form onSubmit={confirmarCodigo} className="mt-6 space-y-4">
              <label className="block space-y-1.5 text-sm font-medium">
                Código de verificação
                <input
                  value={codigo}
                  onChange={(event) => setCodigo(event.target.value.replace(/\D/g, "").slice(0, 8))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{8}"
                  maxLength={8}
                  required
                  className="h-12 w-full rounded-lg border border-input bg-background px-3 text-center text-xl tracking-[0.5em] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </label>
              <Button type="submit" className="h-11 w-full" disabled={enviando}>
                {enviando ? <LoaderCircle className="animate-spin" /> : "Verificar e entrar"}
              </Button>
              <button type="button" className="w-full text-sm text-muted-foreground hover:text-foreground" onClick={() => { setModo(fluxo); setCodigo(""); setErro(null); }}>
                Voltar
              </button>
            </form>
          </>
        ) : modo === "recuperacao" ? (
          <>
            <MailCheck className="mb-3 text-blue-500" size={28} />
            <h2 className="text-xl font-semibold">Recuperar senha</h2>
            <p className="mt-1 text-sm text-muted-foreground">Informe seu e-mail. Se houver uma conta, enviaremos um código para redefinir sua senha.</p>
            <form onSubmit={enviar} className="mt-6 space-y-4">
              <label className="block space-y-1.5 text-sm font-medium">
                E-mail
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required className="h-11 w-full rounded-lg border border-input bg-background px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
              </label>
              <Button type="submit" className="h-11 w-full" disabled={enviando}>
                {enviando ? <LoaderCircle className="animate-spin" /> : "Enviar código de recuperação"}
              </Button>
              <button type="button" className="w-full text-sm text-muted-foreground hover:text-foreground" onClick={voltarAoLogin}>Voltar ao login</button>
            </form>
          </>
        ) : modo === "nova-senha" ? (
          <>
            <MailCheck className="mb-3 text-blue-500" size={28} />
            <h2 className="text-xl font-semibold">Definir nova senha</h2>
            <p className="mt-1 text-sm text-muted-foreground">{mensagem} <span className="font-medium text-foreground">{email}</span></p>
            <form onSubmit={confirmarNovaSenha} className="mt-6 space-y-4">
              <label className="block space-y-1.5 text-sm font-medium">
                Código de recuperação
                <input value={codigo} onChange={(event) => setCodigo(event.target.value.replace(/\D/g, "").slice(0, 8))} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" maxLength={8} required className="h-12 w-full rounded-lg border border-input bg-background px-3 text-center text-xl tracking-[0.5em] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
              </label>
              {campoSenha("Nova senha", senha, setSenha)}
              {campoSenha("Confirmar nova senha", confirmarSenha, setConfirmarSenha)}
              <Button type="submit" className="h-11 w-full" disabled={enviando}>
                {enviando ? <LoaderCircle className="animate-spin" /> : "Redefinir senha"}
              </Button>
              <button type="button" className="w-full text-sm text-muted-foreground hover:text-foreground" onClick={voltarAoLogin}>Voltar ao login</button>
            </form>
          </>
        ) : (
          <>
            <h2 className="text-xl font-semibold">{modo === "cadastro" ? "Criar conta" : "Entrar na conta"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {modo === "cadastro"
                ? "Confirme seu e-mail. O primeiro cadastro será Administrador da Rede; as demais contas começam como Visualizador."
                : "Entre com seu e-mail e senha."}
            </p>
            <form onSubmit={enviar} className="mt-6 space-y-4">
              {modo === "cadastro" && (
                <label className="block space-y-1.5 text-sm font-medium">
                  Nome
                  <input value={nome} onChange={(event) => setNome(event.target.value)} autoComplete="name" required className="h-11 w-full rounded-lg border border-input bg-background px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
                </label>
              )}
              <label className="block space-y-1.5 text-sm font-medium">
                E-mail
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required className="h-11 w-full rounded-lg border border-input bg-background px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
              </label>
              {campoSenha("Senha", senha, setSenha)}
              {modo === "cadastro" && campoSenha("Confirmar senha", confirmarSenha, setConfirmarSenha)}
              <Button type="submit" className="h-11 w-full" disabled={enviando}>
                {enviando ? <LoaderCircle className="animate-spin" /> : modo === "cadastro" ? "Cadastrar" : "Continuar"}
              </Button>
            </form>
            {modo === "login" && (
              <button type="button" className="mt-5 w-full text-sm font-medium text-blue-600 hover:underline" onClick={() => { setModo("cadastro"); setErro(null); setMensagem(null); }}>
                Criar conta
              </button>
            )}
            {modo === "login" && (
              <button type="button" className="mt-4 w-full text-sm font-medium text-blue-600 hover:underline" onClick={() => { setModo("recuperacao"); setSenha(""); setConfirmarSenha(""); setErro(null); setMensagem(null); }}>
                Esqueceu a senha?
              </button>
            )}
            {modo === "cadastro" && (
              <button type="button" className="mt-5 w-full text-sm text-muted-foreground hover:text-foreground" onClick={() => { setModo("login"); setErro(null); }}>
                Já tenho uma conta
              </button>
            )}
          </>
        )}
        {erro && <p role="alert" className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">{erro}</p>}
        {mensagem && modo === "login" && <p role="status" className="mt-4 text-sm text-muted-foreground">{mensagem}</p>}
      </section>
    </main>
  );
}
