import { Router, type Response } from "express";
import pool from "../db";

const router = Router();
const CATEGORIAS = ["Cat5e", "Cat6", "Cat6A"];

function idValido(valor: string) {
  return /^[1-9]\d*$/.test(valor) ? valor : null;
}

function responderErro(res: Response, error: unknown, operacao: string) {
  console.error(`Erro ao ${operacao} patch panel:`, error);
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code: string }).code;
    const message = "message" in error && typeof error.message === "string" ? error.message : "";
    if (message.startsWith("RACK_U:")) return res.status(409).json({ mensagem: message.slice("RACK_U:".length).trim() });
    if (code === "23505") return res.status(409).json({ mensagem: "Já existe um patch panel com essa identificação." });
    if (code === "23503") return res.status(409).json({ mensagem: "O patch panel possui registros relacionados inválidos." });
    if (code === "23514") return res.status(400).json({ mensagem: "Os dados informados não atendem às regras do cadastro." });
  }
  return res.status(500).json({ mensagem: `Não foi possível ${operacao} o patch panel.` });
}

function validar(body: unknown) {
  if (typeof body !== "object" || body === null) return null;
  const dados = body as Record<string, unknown>;
  const nome = typeof dados.nome === "string" ? dados.nome.trim() : "";
  const rackId = idValido(String(dados.rackId ?? ""));
  const portasTotal = Number(dados.portasTotal);
  const categoria = typeof dados.categoria === "string" ? dados.categoria : "";
  const rackPosicaoU =
    dados.rackPosicaoU === undefined || dados.rackPosicaoU === null || dados.rackPosicaoU === ""
      ? null
      : Number(dados.rackPosicaoU);
  const alturaU = dados.alturaU === undefined ? 1 : Number(dados.alturaU);
  if (!nome || !rackId || !Number.isInteger(portasTotal) || portasTotal < 1 || !CATEGORIAS.includes(categoria)) return null;
  if ((rackPosicaoU !== null && (!Number.isInteger(rackPosicaoU) || rackPosicaoU < 1)) ||
    !Number.isInteger(alturaU) || alturaU < 1) return null;
  return { nome, rackId, portasTotal, categoria, rackPosicaoU, alturaU };
}

router.get("/", async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT id::text, nome, rack_id::text AS "rackId", rack_posicao_u AS "rackPosicaoU",
        altura_u AS "alturaU", portas_total AS "portasTotal", categoria
       FROM patch_panels ORDER BY nome`,
    );
    return res.json({ data: result.rows });
  } catch (error) {
    return responderErro(res, error, "listar");
  }
});

router.post("/", async (req, res) => {
  const dados = validar(req.body);
  if (!dados) return res.status(400).json({ mensagem: "Preencha os dados do patch panel corretamente." });
  try {
    const result = await pool.query(
      `INSERT INTO patch_panels (nome, rack_id, portas_total, categoria, rack_posicao_u, altura_u)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id::text, nome, rack_id::text AS "rackId", rack_posicao_u AS "rackPosicaoU",
         altura_u AS "alturaU", portas_total AS "portasTotal", categoria`,
      [dados.nome, dados.rackId, dados.portasTotal, dados.categoria, dados.rackPosicaoU, dados.alturaU],
    );
    return res.status(201).json({ data: result.rows[0] });
  } catch (error) {
    return responderErro(res, error, "cadastrar");
  }
});

router.put("/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensagem: "Identificador de patch panel inválido." });
  const dados = validar(req.body);
  if (!dados) return res.status(400).json({ mensagem: "Preencha os dados do patch panel corretamente." });
  try {
    const result = await pool.query(
      `UPDATE patch_panels SET nome = $1, rack_id = $2, portas_total = $3, categoria = $4,
        rack_posicao_u = $5, altura_u = $6 WHERE id = $7
       RETURNING id::text, nome, rack_id::text AS "rackId", rack_posicao_u AS "rackPosicaoU",
         altura_u AS "alturaU", portas_total AS "portasTotal", categoria`,
      [dados.nome, dados.rackId, dados.portasTotal, dados.categoria, dados.rackPosicaoU, dados.alturaU, id],
    );
    if (result.rowCount === 0) return res.status(404).json({ mensagem: "Patch panel não encontrado." });
    return res.json({ data: result.rows[0] });
  } catch (error) {
    return responderErro(res, error, "atualizar");
  }
});

router.delete("/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensagem: "Identificador de patch panel inválido." });
  try {
    const dependencias = await pool.query("SELECT count(*) FROM pontos_rede WHERE patch_panel_id = $1", [id]);
    const count = Number(dependencias.rows[0].count);
    const existe = await pool.query("SELECT 1 FROM patch_panels WHERE id = $1", [id]);
    if (existe.rowCount === 0) return res.status(404).json({ mensagem: "Patch panel não encontrado." });
    if (count > 0) return res.status(409).json({ mensagem: `Não é possível excluir: há ${count} ponto(s) de rede associado(s) a este patch panel.` });
    const result = await pool.query("DELETE FROM patch_panels WHERE id = $1", [id]);
    if (result.rowCount === 0) return res.status(404).json({ mensagem: "Patch panel não encontrado." });
    return res.status(204).end();
  } catch (error) {
    return responderErro(res, error, "excluir");
  }
});

export default router;
