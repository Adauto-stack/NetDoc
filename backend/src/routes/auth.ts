import { Router } from "express";
import pool from "../db";
import {
  buscarUsuarioAuth,
  consultarPerfil,
  definirCookies,
  limparCookies,
  obterCookie,
  requisitarAuth,
  atualizarSessao,
} from "../auth";

const router = Router();
const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const uuidValido = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

async function respostaAuth(response: globalThis.Response) {
  const texto = await response.text();
  if (!texto) return {};
  try {
    return JSON.parse(texto) as Record<string, unknown>;
  } catch {
    throw new Error(`Supabase respondeu com HTTP ${response.status} sem um JSON válido.`);
  }
}

router.get("/bootstrap-status", async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT EXISTS (SELECT 1 FROM usuarios WHERE ativo = true)
        OR EXISTS (SELECT 1 FROM netdoc_bootstrap WHERE expires_at > now()) AS configurado`,
    );
    return res.json({ data: { cadastroInicialDisponivel: !result.rows[0].configurado } });
  } catch (error) {
    console.error("Erro ao consultar estado inicial de cadastro:", error);
    return res.status(500).json({ mensagem: "Não foi possível verificar a configuração inicial." });
  }
});

router.post("/register", async (req, res) => {
  const { nome, email, senha, confirmarSenha } = req.body ?? {};
  if (typeof nome !== "string" || !nome.trim() || typeof email !== "string" || !emailValido.test(email)) {
    return res.status(400).json({ mensagem: "Informe nome e um e-mail válido." });
  }
  if (typeof senha !== "string" || senha.length < 8 || senha !== confirmarSenha) {
    return res.status(400).json({ mensagem: "A senha deve ter pelo menos 8 caracteres e coincidir com a confirmação." });
  }

  const client = await pool.connect();
  let etapa = "preparação do banco";
  let usuarioAuthId: string | null = null;
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(845231)");
    const admins = await client.query("SELECT 1 FROM usuarios WHERE ativo = true LIMIT 1");
    const pending = await client.query(
      "SELECT auth_user_id FROM netdoc_bootstrap WHERE id = 1 AND expires_at > now() FOR UPDATE",
    );
    const primeiroCadastro = !admins.rowCount && !pending.rowCount;

    etapa = "criação da conta no Supabase";
    const response = await requisitarAuth("/signup", {
      method: "POST",
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password: senha,
        data: { name: nome.trim() },
      }),
    });
    const body = await respostaAuth(response);
    if (!response.ok) {
      await client.query("ROLLBACK");
      const motivo = typeof body.msg === "string" ? body.msg : typeof body.message === "string" ? body.message : undefined;
      const erroCodigo = body.error_code ?? body.code;
      const falhaEmail = /sending confirmation email|confirmation email/i.test(motivo ?? "")
        || erroCodigo === "email_provider_disabled";
      console.error("Supabase recusou o cadastro:", {
        status: response.status,
        erro: erroCodigo ?? (falhaEmail ? "falha no envio do e-mail de confirmação" : "não informado"),
      });
      return res.status(response.status === 429 ? 429 : falhaEmail ? 502 : 400).json({
        mensagem: falhaEmail
          ? "O Supabase não conseguiu enviar o e-mail de confirmação. Verifique o SMTP do Resend, o remetente verificado e os logs de autenticação no Supabase antes de tentar novamente."
          : motivo ?? "O Supabase recusou o cadastro. Verifique se o e-mail já está cadastrado e se a autenticação por e-mail está habilitada.",
      });
    }
    const usuarioBody = typeof body.user === "object" && body.user !== null
      ? body.user as Record<string, unknown>
      : body;
    if (typeof usuarioBody.id !== "string" || !uuidValido.test(usuarioBody.id)) {
      await client.query("ROLLBACK");
      console.error("Resposta inesperada do Supabase ao cadastrar usuário:", { status: response.status });
      return res.status(502).json({ mensagem: "O serviço de autenticação respondeu sem os dados esperados. Tente novamente." });
    }

    const authUserExists = await client.query(
      "SELECT EXISTS (SELECT 1 FROM auth.users WHERE id = $1::uuid) AS existe",
      [usuarioBody.id],
    );
    if (!authUserExists.rows[0].existe) {
      await client.query("ROLLBACK");
      console.warn("O Supabase aceitou o cadastro, mas o ID retornado não existe em auth.users; cadastro não persistido.");
      return res.status(409).json({
        mensagem: "Não foi possível iniciar o cadastro. Tente entrar ou recuperar a senha caso já possua uma conta.",
      });
    }
    usuarioAuthId = usuarioBody.id;

    if (primeiroCadastro) {
      etapa = "salvamento da conta inicial";
      await client.query(
        `INSERT INTO netdoc_bootstrap (id, auth_user_id, email, expires_at)
         VALUES (1, $1, $2, now() + interval '30 minutes')
         ON CONFLICT (id) DO UPDATE SET auth_user_id = EXCLUDED.auth_user_id,
           email = EXCLUDED.email, expires_at = EXCLUDED.expires_at`,
        [usuarioBody.id, email.trim().toLowerCase()],
      );
    }
    etapa = "finalização do cadastro";
    await client.query("COMMIT");
    return res.status(202).json({
      mensagem: primeiroCadastro
        ? "Enviamos um código de verificação para seu e-mail. Esta conta será o administrador inicial."
        : "Enviamos um código de verificação para seu e-mail. Sua conta terá acesso de visualização até um administrador alterar seu cargo.",
      modo: "cadastro",
    });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Erro ao desfazer a transação do cadastro:", rollbackError);
    }
    const detalhe = error instanceof Error ? error.message : "erro não identificado";
    console.error(`Erro ao iniciar cadastro na etapa "${etapa}":`, detalhe);
    if (usuarioAuthId) {
      const supabaseUrl = process.env.SUPABASE_URL;
      const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (supabaseUrl && serviceRoleKey) {
        try {
          const cleanup = await fetch(`${supabaseUrl.replace(/\/+$/, "")}/auth/v1/admin/users/${usuarioAuthId}`, {
            method: "DELETE",
            headers: {
              apikey: serviceRoleKey,
              Authorization: `Bearer ${serviceRoleKey}`,
            },
          });
          if (!cleanup.ok) {
            console.error("Não foi possível remover a conta Auth criada por um cadastro que falhou:", cleanup.status);
          }
        } catch (cleanupError) {
          console.error("Falha ao limpar conta Auth criada por cadastro incompleto:", cleanupError);
        }
      } else {
        console.error("Conta Auth incompleta não foi removida: configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.");
      }
    }
    return res.status(500).json({
      mensagem: etapa === "criação da conta no Supabase"
        ? "Não foi possível concluir o cadastro no Supabase. Verifique a conexão do serviço e tente novamente."
        : "Não foi possível salvar o cadastro no banco de dados. Tente novamente ou contate o administrador.",
    });
  } finally {
    client.release();
  }
});

router.post("/login", async (req, res) => {
  const { email, senha } = req.body ?? {};
  if (typeof email !== "string" || !emailValido.test(email) || typeof senha !== "string" || !senha) {
    return res.status(400).json({ mensagem: "Informe e-mail e senha." });
  }
  try {
    const response = await requisitarAuth("/token?grant_type=password", {
      method: "POST",
      body: JSON.stringify({ email: email.trim().toLowerCase(), password: senha }),
    });
    const session = await respostaAuth(response) as {
      access_token?: string;
      refresh_token?: string;
      user?: { id?: string };
    };
    if (!response.ok || !session.access_token || !session.refresh_token || !session.user?.id) {
      return res.status(401).json({ mensagem: "E-mail ou senha inválidos." });
    }
    const perfil = await consultarPerfil(session.user.id);
    if (!perfil) {
      await requisitarAuth("/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      return res.status(403).json({ mensagem: "Esta conta não possui acesso ao NetDocs." });
    }
    const atividade = await pool.query(
      `UPDATE usuarios SET ultima_atividade_em = now()
       WHERE id = $1 AND ativo = true RETURNING id`,
      [session.user.id],
    );
    if (!atividade.rowCount) {
      await requisitarAuth("/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      return res.status(403).json({ mensagem: "Esta conta não possui acesso ao NetDocs." });
    }
    definirCookies(res, session.access_token, session.refresh_token);
    return res.json({ data: perfil });
  } catch (error) {
    console.error("Erro ao iniciar login:", error);
    return res.status(502).json({ mensagem: "Não foi possível iniciar o login com o serviço de autenticação." });
  }
});

router.post("/forgot-password", async (req, res) => {
  const { email } = req.body ?? {};
  if (typeof email !== "string" || !emailValido.test(email)) {
    return res.status(400).json({ mensagem: "Informe um e-mail válido." });
  }
  try {
    const response = await requisitarAuth("/recover", {
      method: "POST",
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
    if (!response.ok) {
      const details = await response.json() as { msg?: string; message?: string };
      console.error("Supabase não iniciou recuperação de senha:", details.msg ?? details.message);
      return res.status(502).json({ mensagem: "Não foi possível enviar o código de recuperação. Tente novamente mais tarde." });
    }
    return res.status(202).json({ mensagem: "Se o e-mail estiver cadastrado, enviaremos um código para redefinir a senha." });
  } catch (error) {
    console.error("Erro ao solicitar recuperação de senha:", error);
    return res.status(502).json({ mensagem: "Não foi possível solicitar a recuperação de senha." });
  }
});

router.post("/reset-password", async (req, res) => {
  const { email, codigo, senha, confirmarSenha } = req.body ?? {};
  if (typeof email !== "string" || !emailValido.test(email) || typeof codigo !== "string" || !/^\d{8}$/.test(codigo)) {
    return res.status(400).json({ mensagem: "Informe o e-mail e o código de oito dígitos." });
  }
  if (typeof senha !== "string" || senha.length < 8 || senha !== confirmarSenha) {
    return res.status(400).json({ mensagem: "A nova senha deve ter pelo menos 8 caracteres e coincidir com a confirmação." });
  }
  try {
    const verification = await requisitarAuth("/verify", {
      method: "POST",
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        token: codigo,
        type: "recovery",
      }),
    });
    const session = await respostaAuth(verification) as { access_token?: string };
    if (!verification.ok || !session.access_token) {
      return res.status(401).json({ mensagem: "Código de recuperação inválido ou expirado." });
    }

    const update = await requisitarAuth("/user", {
      method: "PUT",
      headers: { Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ password: senha }),
    });
    if (!update.ok) {
      const details = await update.json() as { msg?: string; message?: string };
      console.error("Supabase recusou a redefinição de senha:", details.msg ?? details.message);
      return res.status(502).json({ mensagem: "O código foi aceito, mas não foi possível alterar a senha." });
    }
    await requisitarAuth("/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    limparCookies(res);
    return res.status(204).end();
  } catch (error) {
    console.error("Erro ao redefinir senha:", error);
    return res.status(502).json({ mensagem: "Não foi possível redefinir a senha." });
  }
});

router.post("/verify", async (req, res) => {
  const { email, codigo, modo } = req.body ?? {};
  if (typeof email !== "string" || !emailValido.test(email) || typeof codigo !== "string" || !/^\d{8}$/.test(codigo)) {
    return res.status(400).json({ mensagem: "Informe o e-mail e o código de oito dígitos." });
  }
  if (modo !== "cadastro" && modo !== "login") {
    return res.status(400).json({ mensagem: "Fluxo de verificação inválido." });
  }
  if (modo === "login") {
    return res.status(400).json({ mensagem: "Entre com e-mail e senha; não é necessário um código por e-mail." });
  }
  try {
    const response = await requisitarAuth("/verify", {
      method: "POST",
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        token: codigo,
        type: modo === "cadastro" ? "signup" : "email",
      }),
    });
    const session = await respostaAuth(response) as {
      access_token?: string;
      refresh_token?: string;
      user?: { id?: string; email?: string };
    };
    if (!response.ok || !session.access_token || !session.refresh_token || !session.user?.id) {
      return res.status(401).json({ mensagem: "Código inválido ou expirado." });
    }

    if (modo === "cadastro") {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query("SELECT pg_advisory_xact_lock(845231)");
        const bootstrap = await client.query(
          "SELECT auth_user_id::text, email FROM netdoc_bootstrap WHERE id = 1 AND expires_at > now() FOR UPDATE",
        );
        const nome = await buscarUsuarioAuth(session.access_token);
        if (!nome) {
          await client.query("ROLLBACK");
          return res.status(401).json({ mensagem: "Não foi possível validar a conta." });
        }
        const primeiroAdministrador = bootstrap.rows[0]?.auth_user_id === session.user.id
          && bootstrap.rows[0]?.email === email.trim().toLowerCase();
        await client.query(
          `INSERT INTO usuarios (id, nome, email, cargo)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (id) DO NOTHING`,
          [session.user.id, nome.nome, email.trim().toLowerCase(), primeiroAdministrador ? "administrador" : "visualizador"],
        );
        if (primeiroAdministrador) {
          await client.query("DELETE FROM netdoc_bootstrap WHERE id = 1");
        }
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    } else {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query("SELECT pg_advisory_xact_lock(845231)");
        const existente = await client.query(
          "SELECT 1 FROM usuarios WHERE id = $1",
          [session.user.id],
        );
        if (!existente.rowCount) {
          const usuarioAuth = await buscarUsuarioAuth(session.access_token);
          if (!usuarioAuth || usuarioAuth.email.toLowerCase() !== email.trim().toLowerCase()) {
            await client.query("ROLLBACK");
            return res.status(401).json({ mensagem: "Não foi possível validar a conta." });
          }
          const bootstrap = await client.query(
            "SELECT auth_user_id::text, email FROM netdoc_bootstrap WHERE id = 1 AND expires_at > now() FOR UPDATE",
          );
          const primeiroAdministrador = bootstrap.rows[0]?.auth_user_id === session.user.id
            && bootstrap.rows[0]?.email === usuarioAuth.email.toLowerCase();
          await client.query(
            `INSERT INTO usuarios (id, nome, email, cargo)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (id) DO NOTHING`,
            [
              session.user.id,
              usuarioAuth.nome,
              usuarioAuth.email.toLowerCase(),
              primeiroAdministrador ? "administrador" : "visualizador",
            ],
          );
          if (primeiroAdministrador) {
            await client.query("DELETE FROM netdoc_bootstrap WHERE id = 1");
          }
        }
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }

    const perfil = await consultarPerfil(session.user.id);
    if (!perfil) return res.status(403).json({ mensagem: "Esta conta não possui acesso ao NetDocs." });
    await pool.query(
      "UPDATE usuarios SET ultima_atividade_em = now() WHERE id = $1 AND ativo = true",
      [session.user.id],
    );
    definirCookies(res, session.access_token, session.refresh_token);
    return res.json({ data: perfil });
  } catch (error) {
    console.error("Erro ao verificar código:", error);
    return res.status(500).json({ mensagem: "Não foi possível concluir a verificação." });
  }
});

router.get("/session", async (req, res) => {
  try {
    const usuario = await atualizarSessao(req, res);
    return res.json({ data: usuario });
  } catch (error) {
    console.error("Erro ao recuperar sessão:", error);
    return res.status(500).json({ mensagem: "Não foi possível recuperar a sessão." });
  }
});

router.post("/logout", async (req, res) => {
  const accessToken = obterCookie(req, "netdoc_access");
  try {
    await atualizarSessao(req, res);
  } catch (error) {
    console.error("Erro ao registrar atividade antes de encerrar sessão:", error);
  }
  if (accessToken) {
    try {
      await requisitarAuth("/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
      });
    } catch (error) {
      console.error("Erro ao encerrar sessão no Supabase:", error);
    }
  }
  limparCookies(res);
  return res.status(204).end();
});

export default router;
