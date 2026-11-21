import type { NextFunction, Request, Response } from "express";
import pool from "./db";

export type Cargo = "administrador" | "gerente" | "visualizador";

export interface UsuarioAutenticado {
  id: string;
  nome: string;
  email: string;
  cargo: Cargo;
}

declare module "express-serve-static-core" {
  interface Request {
    usuario?: UsuarioAutenticado;
  }
}

function configuracaoObrigatoria(nome: string, valor: string | undefined) {
  if (!valor) throw new Error(`Configure ${nome} no backend.`);
  return valor;
}

const supabaseUrl = configuracaoObrigatoria("SUPABASE_URL", process.env.SUPABASE_URL).replace(/\/+$/, "");
const supabaseKey = configuracaoObrigatoria(
  "SUPABASE_PUBLISHABLE_KEY",
  process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY,
);

export function obterCookie(req: Request, nome: string) {
  const cookies = req.headers.cookie?.split(";") ?? [];
  const entrada = cookies.find((cookie) => cookie.trim().startsWith(`${nome}=`));
  if (!entrada) return undefined;
  try {
    return decodeURIComponent(entrada.trim().slice(nome.length + 1));
  } catch {
    return undefined;
  }
}

export function definirCookies(res: Response, accessToken: string, refreshToken: string) {
  const seguro = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader("Set-Cookie", [
    `netdoc_access=${encodeURIComponent(accessToken)}; Path=/api; HttpOnly; SameSite=Lax; Max-Age=3600${seguro}`,
    `netdoc_refresh=${encodeURIComponent(refreshToken)}; Path=/api; HttpOnly; SameSite=Lax; Max-Age=2592000${seguro}`,
  ]);
}

export function limparCookies(res: Response) {
  const seguro = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader("Set-Cookie", [
    `netdoc_access=; Path=/api; HttpOnly; SameSite=Lax; Max-Age=0${seguro}`,
    `netdoc_refresh=; Path=/api; HttpOnly; SameSite=Lax; Max-Age=0${seguro}`,
  ]);
}

async function requisitarAuth(path: string, init: RequestInit) {
  return fetch(`${supabaseUrl}/auth/v1${path}`, {
    ...init,
    headers: {
      apikey: supabaseKey,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
}

export async function buscarUsuarioAuth(accessToken: string) {
  const response = await requisitarAuth("/user", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) return null;
  const body = await response.json() as { id?: string; email?: string; user_metadata?: { name?: string } };
  if (!body.id || !body.email) return null;
  return { id: body.id, email: body.email, nome: body.user_metadata?.name ?? body.email };
}

export async function consultarPerfil(id: string): Promise<UsuarioAutenticado | null> {
  const result = await pool.query<UsuarioAutenticado>(
    "SELECT id::text, nome, email, cargo FROM usuarios WHERE id = $1 AND ativo = true",
    [id],
  );
  return result.rows[0] ?? null;
}

export async function atualizarSessao(req: Request, res: Response) {
  let accessToken = obterCookie(req, "netdoc_access");
  const refreshToken = obterCookie(req, "netdoc_refresh");
  if (!accessToken && !refreshToken) return null;

  let usuarioAuth = accessToken ? await buscarUsuarioAuth(accessToken) : null;
  if (!usuarioAuth && refreshToken) {
    const refreshed = await requisitarAuth("/token?grant_type=refresh_token", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (refreshed.ok) {
      const session = await refreshed.json() as { access_token?: string; refresh_token?: string };
      if (!session.access_token || !session.refresh_token) {
        limparCookies(res);
        return null;
      }
      accessToken = session.access_token;
      definirCookies(res, session.access_token, session.refresh_token);
      usuarioAuth = await buscarUsuarioAuth(accessToken);
    }
  }
  if (!usuarioAuth) {
    limparCookies(res);
    return null;
  }
  const atividade = await pool.query(
    `UPDATE usuarios
     SET ultima_atividade_em = now()
     WHERE id = $1 AND ativo = true
       AND ultima_atividade_em >= now() - interval '14 days'
     RETURNING id`,
    [usuarioAuth.id],
  );
  if (!atividade.rowCount) {
    if (accessToken) {
      try {
        await requisitarAuth("/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
        });
      } catch (error) {
        console.error("Erro ao revogar sessão expirada por inatividade:", error);
      }
    }
    limparCookies(res);
    return null;
  }
  return consultarPerfil(usuarioAuth.id);
}

export async function exigirUsuario(req: Request, res: Response, next: NextFunction) {
  try {
    const usuario = await atualizarSessao(req, res);
    if (!usuario) return res.status(401).json({ mensagem: "Faça login para continuar." });
    req.usuario = usuario;
    return next();
  } catch (error) {
    console.error("Erro ao validar sessão:", error);
    return res.status(500).json({ mensagem: "Não foi possível validar a sessão." });
  }
}

export function exigirCargos(...cargos: Cargo[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.usuario || !cargos.includes(req.usuario.cargo)) {
      return res.status(403).json({ mensagem: "Você não tem permissão para esta ação." });
    }
    return next();
  };
}

export { requisitarAuth };
