import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AuthContext, type AuthContextValue, type Usuario } from "./authcontext";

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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroSessao, setErroSessao] = useState<string | null>(null);

  const atualizarUsuario = useCallback(async () => {
    const perfil = await requisicao<Usuario | null>("/session");
    setUsuario(perfil);
    setErroSessao(null);
  }, []);

  useEffect(() => {
    let ativo = true;
    requisicao<Usuario | null>("/session")
      .then((perfil) => {
        if (ativo) {
          setUsuario(perfil);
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
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    usuario,
    carregando,
    erroSessao,
    iniciarLogin: async (email, senha) => {
      await requisicao<never>("/login", { method: "POST", body: JSON.stringify({ email, senha }) });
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
    },
    sair: async () => {
      await requisicao<void>("/logout", { method: "POST" });
      setUsuario(null);
    },
    atualizarUsuario,
  }), [usuario, carregando, erroSessao, atualizarUsuario]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
