import { Router, type Response } from "express";
import pool from "../db";

const router = Router();
const CATEGORIAS = ["Cat5e", "Cat6", "Cat6A"];
const STATUS = ["Ativo", "Inativo", "Defeito", "Reservado"];

function idValido(valor: string) {
  return /^[1-9]\d*$/.test(valor) ? valor : null;
}

function responderErro(res: Response, error: unknown, operacao: string) {
  console.error(`Erro ao ${operacao} ponto de rede:`, error);
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code: string }).code;
    if (code === "23505") return res.status(409).json({ mensagem: "Código do ponto ou porta já está em uso." });
    if (code === "23503") return res.status(409).json({ mensagem: "Um dos locais ou equipamentos relacionados não existe." });
    if (code === "23514" || code === "P0001") return res.status(400).json({ mensagem: "Uma porta selecionada não existe no equipamento ou os dados não atendem às regras do cadastro." });
  }
  return res.status(500).json({ mensagem: `Não foi possível ${operacao} o ponto de rede.` });
}

function validar(body: unknown) {
  if (typeof body !== "object" || body === null) return null;
  const dados = body as Record<string, unknown>;
  const nome = typeof dados.nome === "string" ? dados.nome.trim() : "";
  const localId = idValido(String(dados.localId ?? ""));
  const patchPanelId = idValido(String(dados.patchPanelId ?? ""));
  const portaPP = Number(dados.portaPP);
  const switchId = idValido(String(dados.switchId ?? ""));
  const portaSW = Number(dados.portaSW);
  const categoria = typeof dados.categoria === "string" ? dados.categoria : "";
  const status = typeof dados.status === "string" ? dados.status : "";
  if (!nome || !localId || !patchPanelId || !Number.isInteger(portaPP) || portaPP < 1 ||
    !switchId || !Number.isInteger(portaSW) || portaSW < 1 ||
    !CATEGORIAS.includes(categoria) || !STATUS.includes(status)) return null;
  return { nome, localId, patchPanelId, portaPP, switchId, portaSW, categoria, status };
}

const CAMPOS = `id::text, nome, local_id::text AS "localId",
  patch_panel_id::text AS "patchPanelId", porta_pp AS "portaPP",
  switch_id::text AS "switchId", porta_sw AS "portaSW", categoria, status`;

router.get("/", async (_req, res) => {
  try {
    const result = await pool.query(`SELECT ${CAMPOS} FROM pontos_rede ORDER BY nome`);
    return res.json({ data: result.rows });
  } catch (error) {
    return responderErro(res, error, "listar");
  }
});

router.post("/", async (req, res) => {
  const dados = validar(req.body);
  if (!dados) return res.status(400).json({ mensagem: "Preencha os dados do ponto de rede corretamente." });
  try {
    const result = await pool.query(
      `INSERT INTO pontos_rede (nome, local_id, patch_panel_id, porta_pp, switch_id, porta_sw, categoria, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING ${CAMPOS}`,
      [dados.nome, dados.localId, dados.patchPanelId, dados.portaPP, dados.switchId, dados.portaSW, dados.categoria, dados.status],
    );
    return res.status(201).json({ data: result.rows[0] });
  } catch (error) {
    return responderErro(res, error, "cadastrar");
  }
});

router.put("/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensagem: "Identificador do ponto inválido." });
  const dados = validar(req.body);
  if (!dados) return res.status(400).json({ mensagem: "Preencha os dados do ponto de rede corretamente." });
  try {
    const result = await pool.query(
      `UPDATE pontos_rede SET nome = $1, local_id = $2, patch_panel_id = $3, porta_pp = $4,
        switch_id = $5, porta_sw = $6, categoria = $7, status = $8 WHERE id = $9
       RETURNING ${CAMPOS}`,
      [dados.nome, dados.localId, dados.patchPanelId, dados.portaPP, dados.switchId, dados.portaSW, dados.categoria, dados.status, id],
    );
    if (result.rowCount === 0) return res.status(404).json({ mensagem: "Ponto de rede não encontrado." });
    return res.json({ data: result.rows[0] });
  } catch (error) {
    return responderErro(res, error, "atualizar");
  }
});

router.delete("/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensagem: "Identificador do ponto inválido." });
  try {
    const dependencias = await pool.query("SELECT count(*) FROM testes_certificacao WHERE ponto_id = $1", [id]);
    const count = Number(dependencias.rows[0].count);
    const existe = await pool.query("SELECT 1 FROM pontos_rede WHERE id = $1", [id]);
    if (existe.rowCount === 0) return res.status(404).json({ mensagem: "Ponto de rede não encontrado." });
    if (count > 0) return res.status(409).json({ mensagem: `Não é possível excluir: este ponto possui ${count} laudo(s) de certificação associados.` });
    const result = await pool.query("DELETE FROM pontos_rede WHERE id = $1", [id]);
    if (result.rowCount === 0) return res.status(404).json({ mensagem: "Ponto de rede não encontrado." });
    return res.status(204).end();
  } catch (error) {
    return responderErro(res, error, "excluir");
  }
});

export default router;
