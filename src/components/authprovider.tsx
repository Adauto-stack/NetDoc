import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AuthContext, type AuthContextValue, type ContaLembrada, type Usuario } from "./authcontext";

const CHAVE_CONTA_LEMBRADA = "netdocs-conta-local";

async function requisicao<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/auth${path}`, {
    ...init,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (response.status === 204) return undefined as T;
  let body: { data?: T; mensagem?: string };
  try {
    body = await response.json() as { data?: T; mensagem?: string };
  } catch {
    throw new Error("Não foi possível interpretar a resposta do servidor de autenticação.");
  }
  if (!response.ok) throw new Error(body.mensagem ?? `Falha na autenticação (${response.status}).`);
  return body.data as T;
}

function lerContaLembrada(): ContaLembrada | null {
  try {
    const salvo = localStorage.getItem(CHAVE_CONTA_LEMBRADA);
    if (!salvo) return null;
    const conta = JSON.parse(salvo) as Partial<ContaLembrada>;
    if (
      typeof conta.nome !== "string"
      || typeof conta.email !== "string"
      || typeof conta.ultimaAtividade !== "number"
      || !Number.isFinite(conta.ultimaAtividade)
    ) {
      localStorage.removeItem(CHAVE_CONTA_LEMBRADA);
      return null;
    }
    return conta as ContaLembrada;
  } catch (error) {
    console.error("Não foi possível ler a conta lembrada neste navegador:", error);
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [contaLembrada, setContaLembrada] = useState<ContaLembrada | null>(lerContaLembrada);
  const [carregando, setCarregando] = useState(true);
  const [erroSessao, setErroSessao] = useState<string | null>(null);

  const lembrarUsuario = useCallback((perfil: Usuario) => {
    const conta = { nome: perfil.nome, email: perfil.email, ultimaAtividade: Date.now() };
    try {
      localStorage.setItem(CHAVE_CONTA_LEMBRADA, JSON.stringify(conta));
    } catch (error) {
      console.error("Não foi possível salvar a conta neste navegador:", error);
    }
    setContaLembrada(conta);
  }, []);

  const atualizarUsuario = useCallback(async () => {
    const perfil = await requisicao<Usuario | null>("/session");
    setUsuario(perfil);
    if (perfil) lembrarUsuario(perfil);
    setErroSessao(null);
  }, [lembrarUsuario]);

  useEffect(() => {
    let ativo = true;
    requisicao<Usuario | null>("/session")
      .then((perfil) => {
        if (ativo) {
          setUsuario(perfil);
          if (perfil) lembrarUsuario(perfil);
          setErroSessao(null);
        }
      })
      .catch((error: unknown) => {
        if (ativo) {
          setUsuario(null);
          setErroSessao(error instanceof Error ? error.message : "Não foi possível recuperar a sessão.");
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => { ativo = false; };
  }, [lembrarUsuario]);

  const value = useMemo<AuthContextValue>(() => ({
    usuario,
    contaLembrada,
    carregando,
    erroSessao,
    iniciarLogin: async (email, senha) => {
      const perfil = await requisicao<Usuario>("/login", { method: "POST", body: JSON.stringify({ email, senha }) });
      setUsuario(perfil);
      lembrarUsuario(perfil);
    },
    iniciarCadastro: async (dados) => {
      await requisicao<never>("/register", { method: "POST", body: JSON.stringify(dados) });
    },
    solicitarRecuperacao: async (email) => {
      await requisicao<never>("/forgot-password", { method: "POST", body: JSON.stringify({ email }) });
    },
    redefinirSenha: async (email, codigo, senha, confirmarSenha) => {
      await requisicao<never>("/reset-password", {
        method: "POST",
        body: JSON.stringify({ email, codigo, senha, confirmarSenha }),
      });
    },
    verificarCodigo: async (email, codigo, modo) => {
      const perfil = await requisicao<Usuario>("/verify", {
        method: "POST",
        body: JSON.stringify({ email, codigo, modo }),
      });
      setUsuario(perfil);
      lembrarUsuario(perfil);
    },
    sair: async () => {
      await requisicao<void>("/logout", { method: "POST" });
      if (usuario) lembrarUsuario(usuario);
      setUsuario(null);
    },
    limparContaLembrada: () => {
      try {
        localStorage.removeItem(CHAVE_CONTA_LEMBRADA);
      } catch (error) {
        console.error("Não foi possível remover a conta lembrada deste navegador:", error);
      }
      setContaLembrada(null);
    },
    atualizarUsuario,
  }), [usuario, contaLembrada, carregando, erroSessao, atualizarUsuario, lembrarUsuario]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
