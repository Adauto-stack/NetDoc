import { Router } from "express";
import pool from "../db";
import { exigirCargos, type Cargo } from "../auth";

const router = Router();
const cargos: Cargo[] = ["administrador", "gerente", "visualizador"];
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!serviceRoleKey) {
  throw new Error("Configure SUPABASE_SERVICE_ROLE_KEY no backend para habilitar o gerenciamento de contas.");
}

router.get("/", exigirCargos("administrador", "gerente"), async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT id::text, nome, email, cargo, criado_em AS \"criadoEm\" FROM usuarios WHERE ativo = true ORDER BY nome",
    );
    return res.json({ data: result.rows });
  } catch (error) {
    console.error("Erro ao listar usuários:", error);
    return res.status(500).json({ mensagem: "Não foi possível listar os usuários." });
  }
});

router.post("/", exigirCargos("administrador"), async (req, res) => {
  const { nome, email, senha, confirmarSenha, cargo } = req.body ?? {};
  if (typeof nome !== "string" || !nome.trim() || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ mensagem: "Informe nome e um e-mail válido." });
  }
  if (typeof senha !== "string" || senha.length < 8 || senha !== confirmarSenha) {
    return res.status(400).json({ mensagem: "A senha deve ter pelo menos 8 caracteres e coincidir com a confirmação." });
  }
  if (!cargos.includes(cargo)) return res.status(400).json({ mensagem: "Cargo inválido." });

  const supabaseUrl = process.env.SUPABASE_URL;
  if (!supabaseUrl) return res.status(500).json({ mensagem: "Configure SUPABASE_URL no backend." });
  let authUserId: string | undefined;
  try {
    const invited = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password: senha,
        email_confirm: true,
        user_metadata: { name: nome.trim() },
      }),
    });
    const inviteBody = await invited.json() as { id?: string; msg?: string; message?: string };
    if (!invited.ok || !inviteBody.id) {
      return res.status(invited.status === 422 ? 409 : 502).json({
        mensagem: inviteBody.msg ?? inviteBody.message ?? "Não foi possível enviar o convite.",
      });
    }
    authUserId = inviteBody.id;
    const result = await pool.query(
      `INSERT INTO usuarios (id, nome, email, cargo)
       VALUES ($1, $2, $3, $4)
       RETURNING id::text, nome, email, cargo, criado_em AS "criadoEm"`,
      [authUserId, nome.trim(), email.trim().toLowerCase(), cargo],
    );
    return res.status(201).json({ data: result.rows[0] });
  } catch (error) {
    console.error("Erro ao criar usuário:", error);
    if (authUserId) {
      try {
        await fetch(`${supabaseUrl}/auth/v1/admin/users/${authUserId}`, {
          method: "DELETE",
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
          },
        });
      } catch (cleanupError) {
        console.error("Erro ao remover conta de autenticação sem perfil:", cleanupError);
      }
    }
    return res.status(500).json({ mensagem: "Não foi possível criar a conta. Verifique se o e-mail já está cadastrado." });
  }
});

router.patch("/:id/cargo", exigirCargos("administrador"), async (req, res) => {
  const { id } = req.params;
  const { cargo } = req.body ?? {};
  if (!cargos.includes(cargo)) return res.status(400).json({ mensagem: "Cargo inválido." });
  if (id === req.usuario?.id) return res.status(409).json({ mensagem: "Você não pode alterar o próprio cargo." });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(845232)");
    const alvo = await client.query("SELECT cargo FROM usuarios WHERE id = $1 AND ativo = true FOR UPDATE", [id]);
    if (!alvo.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ mensagem: "Usuário não encontrado." });
    }
    if (alvo.rows[0].cargo === "administrador" && cargo !== "administrador") {
      const admins = await client.query("SELECT count(*) FROM usuarios WHERE cargo = 'administrador' AND ativo = true");
      if (Number(admins.rows[0].count) <= 1) {
        await client.query("ROLLBACK");
        return res.status(409).json({ mensagem: "O sistema precisa manter pelo menos um administrador." });
      }
    }
    const result = await client.query(
      `UPDATE usuarios SET cargo = $1
       WHERE id = $2 RETURNING id::text, nome, email, cargo, criado_em AS "criadoEm"`,
      [cargo, id],
    );
    await client.query("COMMIT");
    return res.json({ data: result.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Erro ao alterar cargo:", error);
    return res.status(500).json({ mensagem: "Não foi possível alterar o cargo." });
  } finally {
    client.release();
  }
});

router.delete("/:id", exigirCargos("administrador"), async (req, res) => {
  const { id } = req.params;
  if (id === req.usuario?.id) return res.status(409).json({ mensagem: "Você não pode excluir a própria conta." });
  const supabaseUrl = process.env.SUPABASE_URL;
  if (!supabaseUrl) return res.status(500).json({ mensagem: "Configure SUPABASE_URL no backend." });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(845232)");
    const alvo = await client.query("SELECT cargo FROM usuarios WHERE id = $1 AND ativo = true", [id]);
    if (!alvo.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ mensagem: "Usuário não encontrado." });
    }
    if (alvo.rows[0].cargo === "administrador") {
      const admins = await client.query("SELECT count(*) FROM usuarios WHERE cargo = 'administrador' AND ativo = true");
      if (Number(admins.rows[0].count) <= 1) {
        await client.query("ROLLBACK");
        return res.status(409).json({ mensagem: "O sistema precisa manter pelo menos um administrador." });
      }
    }

    const response = await fetch(`${supabaseUrl}/auth/v1/admin/users/${id}`, {
      method: "DELETE",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
    });
    if (!response.ok) {
      await client.query("ROLLBACK");
      console.error("Supabase recusou a exclusão da conta:", response.status);
      return res.status(502).json({ mensagem: "Não foi possível excluir a conta no serviço de autenticação." });
    }
    await client.query("COMMIT");
    return res.status(204).end();
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Erro ao excluir usuário:", error);
    return res.status(500).json({ mensagem: "Não foi possível excluir o usuário." });
  } finally {
    client.release();
  }
});

export default router;
