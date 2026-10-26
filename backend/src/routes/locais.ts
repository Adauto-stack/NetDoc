import { Router, type Response } from "express";
import pool from "../db";

const router = Router();

function idValido(valor: string) {
  return /^[1-9]\d*$/.test(valor) ? valor : null;
}

function responderErro(res: Response, error: unknown, operacao: string) {
  console.error(`Erro ao ${operacao} local:`, error);
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code: string }).code;
    if (code === "23505") return res.status(409).json({ mensagem: "Já existe um local com esse nome neste bloco." });
    if (code === "23503") return res.status(409).json({ mensagem: "O local possui registros relacionados e não pode ser excluído." });
  }
  return res.status(500).json({ mensagem: `Não foi possível ${operacao} o local.` });
}

router.get("/teste", async (_req, res) => {
  try {
    const result = await pool.query("SELECT COUNT(*) FROM locais");
    return res.json({ status: "ok", mensagem: "Conexão com o banco de dados bem-sucedida", data: result.rows[0].count });
  } catch (error) {
    return responderErro(res, error, "testar conexão com");
  }
});

router.get("/", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT id::text, nome, bloco, descricao FROM locais ORDER BY bloco, nome",
    );
    return res.json({ data: result.rows });
  } catch (error) {
    return responderErro(res, error, "listar");
  }
});

router.get("/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensagem: "O id deve ser um inteiro positivo." });
  try {
    const result = await pool.query(
      "SELECT id::text, nome, bloco, descricao FROM locais WHERE id = $1",
      [id],
    );
    if (result.rowCount === 0) return res.status(404).json({ mensagem: "Local não encontrado." });
    return res.json({ data: result.rows[0] });
  } catch (error) {
    return responderErro(res, error, "buscar");
  }
});

router.post("/", async (req, res) => {
  const { nome, bloco, descricao } = req.body ?? {};
  if (typeof nome !== "string" || !nome.trim() || typeof bloco !== "string" || !bloco.trim()) {
    return res.status(400).json({ mensagem: "Informe o nome e o bloco do local." });
  }
  try {
    const result = await pool.query(
      `INSERT INTO locais (nome, bloco, descricao) VALUES ($1, $2, $3)
       RETURNING id::text, nome, bloco, descricao`,
      [nome.trim(), bloco.trim(), typeof descricao === "string" && descricao.trim() ? descricao.trim() : null],
    );
    return res.status(201).json({ data: result.rows[0] });
  } catch (error) {
    return responderErro(res, error, "cadastrar");
  }
});

router.put("/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensagem: "O id deve ser um inteiro positivo." });
  const { nome, bloco, descricao } = req.body ?? {};
  if (typeof nome !== "string" || !nome.trim() || typeof bloco !== "string" || !bloco.trim()) {
    return res.status(400).json({ mensagem: "Informe o nome e o bloco do local." });
  }
  try {
    const result = await pool.query(
      `UPDATE locais SET nome = $1, bloco = $2, descricao = $3 WHERE id = $4
       RETURNING id::text, nome, bloco, descricao`,
      [nome.trim(), bloco.trim(), typeof descricao === "string" && descricao.trim() ? descricao.trim() : null, id],
    );
    if (result.rowCount === 0) return res.status(404).json({ mensagem: "Local não encontrado." });
    return res.json({ data: result.rows[0] });
  } catch (error) {
    return responderErro(res, error, "atualizar");
  }
});

router.delete("/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensagem: "O id deve ser um inteiro positivo." });
  try {
    const local = await pool.query("SELECT id FROM locais WHERE id = $1", [id]);
    if (local.rowCount === 0) return res.status(404).json({ mensagem: "Local não encontrado." });

    const dependencias = await pool.query(
      `SELECT
        (SELECT count(*) FROM racks WHERE local_id = $1) AS racks,
        (SELECT count(*) FROM switches s JOIN racks r ON r.id = s.rack_id WHERE r.local_id = $1) AS switches,
        (SELECT count(*) FROM patch_panels p JOIN racks r ON r.id = p.rack_id WHERE r.local_id = $1) AS patch_panels,
        (SELECT count(*) FROM pontos_rede WHERE local_id = $1) AS pontos`,
      [id],
    );
    const counts = dependencias.rows[0] as Record<string, string>;
    const relacionados = [
      Number(counts.racks) > 0 && `${counts.racks} rack(s)`,
      Number(counts.switches) > 0 && `${counts.switches} switch(es)`,
      Number(counts.patch_panels) > 0 && `${counts.patch_panels} patch panel(s)`,
      Number(counts.pontos) > 0 && `${counts.pontos} ponto(s) de rede`,
    ].filter(Boolean);
    if (relacionados.length > 0) {
      return res.status(409).json({
        mensagem: `Não é possível excluir: este local possui ${relacionados.join(", ")}. Remova ou reassocie esses registros primeiro.`,
      });
    }
    await pool.query("DELETE FROM locais WHERE id = $1", [id]);
    return res.status(204).end();
  } catch (error) {
    return responderErro(res, error, "excluir");
  }
});

export default router;
