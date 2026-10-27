import { Router } from "express";
import pool from "../db";

const router = Router();
const normas = ["TIA-568.2-D", "ISO 11801 Cat6", "ISO 11801 Cat6A"];
const resultados = ["PASS", "FAIL"];

interface DadosTeste {
  id: string;
  pontoId: string;
  norma: string;
  next: number;
  atenuacao: number;
  data: string;
  tecnico: string;
  resultado: string;
}

function validar(body: unknown): DadosTeste | null {
  if (!body || typeof body !== "object") return null;
  const dados = body as Record<string, unknown>;
  const id = typeof dados.id === "string" ? dados.id.trim() : "";
  const pontoId = typeof dados.pontoId === "string" ? dados.pontoId.trim() : "";
  const norma = typeof dados.norma === "string" ? dados.norma : "";
  const data = typeof dados.data === "string" ? dados.data : "";
  const tecnico = typeof dados.tecnico === "string" ? dados.tecnico.trim() : "";
  const resultado = typeof dados.resultado === "string" ? dados.resultado : "";
  const next = Number(dados.next);
  const atenuacao = Number(dados.atenuacao);
  if (!id || id.length > 100 || !pontoId || !normas.includes(norma)
    || !Number.isFinite(next) || next <= 0 || !Number.isFinite(atenuacao) || atenuacao <= 0
    || !/^\d{4}-\d{2}-\d{2}$/.test(data) || !tecnico || !resultados.includes(resultado)) return null;
  return { id, pontoId, norma, next, atenuacao, data, tecnico, resultado };
}

const campos = `t.laudo AS id, p.nome AS "pontoId", t.norma, t.next_db::float8 AS next,
  t.atenuacao_db::float8 AS atenuacao, t.data_teste::text AS data, t.tecnico,
  t.resultado, l.nome AS local, l.bloco`;

async function buscarTeste(id: string) {
  const result = await pool.query(
    `SELECT ${campos}
     FROM testes_certificacao t
     JOIN pontos_rede p ON p.id = t.ponto_id
     JOIN locais l ON l.id = p.local_id
     WHERE t.laudo = $1`,
    [id],
  );
  return result.rows[0];
}

async function pontoDbId(pontoId: string) {
  const result = await pool.query("SELECT id FROM pontos_rede WHERE nome = $1", [pontoId]);
  return result.rows[0]?.id as string | undefined;
}

router.get("/", async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${campos}
       FROM testes_certificacao t
       JOIN pontos_rede p ON p.id = t.ponto_id
       JOIN locais l ON l.id = p.local_id
       ORDER BY t.data_teste DESC, t.laudo`,
    );
    return res.json({ data: result.rows });
  } catch (error) {
    console.error("Erro ao listar testes de certificação:", error);
    return res.status(500).json({ mensagem: "Não foi possível carregar os testes de certificação." });
  }
});

router.post("/", async (req, res) => {
  const dados = validar(req.body);
  if (!dados) return res.status(400).json({ mensagem: "Preencha corretamente os dados do teste de certificação." });
  try {
    const pointId = await pontoDbId(dados.pontoId);
    if (!pointId) return res.status(400).json({ mensagem: "O ponto de rede selecionado não existe." });
    const future = await pool.query("SELECT $1::date > current_date AS futuro", [dados.data]);
    if (future.rows[0].futuro) return res.status(400).json({ mensagem: "A data do teste não pode ser no futuro." });
    await pool.query(
      `INSERT INTO testes_certificacao (laudo, ponto_id, norma, next_db, atenuacao_db, data_teste, tecnico, resultado)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [dados.id, pointId, dados.norma, dados.next, dados.atenuacao, dados.data, dados.tecnico, dados.resultado],
    );
    return res.status(201).json({ data: await buscarTeste(dados.id) });
  } catch (error) {
    console.error("Erro ao cadastrar teste de certificação:", error);
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      return res.status(409).json({ mensagem: "Já existe um teste com esse código." });
    }
    return res.status(500).json({ mensagem: "Não foi possível cadastrar o teste de certificação." });
  }
});

router.put("/:id", async (req, res) => {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  const dados = validar(req.body);
  if (!id || !dados) return res.status(400).json({ mensagem: "Preencha corretamente os dados do teste de certificação." });
  try {
    const pointId = await pontoDbId(dados.pontoId);
    if (!pointId) return res.status(400).json({ mensagem: "O ponto de rede selecionado não existe." });
    const future = await pool.query("SELECT $1::date > current_date AS futuro", [dados.data]);
    if (future.rows[0].futuro) return res.status(400).json({ mensagem: "A data do teste não pode ser no futuro." });
    const result = await pool.query(
      `UPDATE testes_certificacao
       SET laudo = $1, ponto_id = $2, norma = $3, next_db = $4, atenuacao_db = $5,
           data_teste = $6, tecnico = $7, resultado = $8
       WHERE laudo = $9`,
      [dados.id, pointId, dados.norma, dados.next, dados.atenuacao, dados.data, dados.tecnico, dados.resultado, id],
    );
    if (!result.rowCount) return res.status(404).json({ mensagem: "Teste de certificação não encontrado." });
    return res.json({ data: await buscarTeste(dados.id) });
  } catch (error) {
    console.error("Erro ao atualizar teste de certificação:", error);
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      return res.status(409).json({ mensagem: "Já existe um teste com esse código." });
    }
    return res.status(500).json({ mensagem: "Não foi possível atualizar o teste de certificação." });
  }
});

router.delete("/:id", async (req, res) => {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!id) return res.status(400).json({ mensagem: "Código do teste inválido." });
  try {
    const result = await pool.query("DELETE FROM testes_certificacao WHERE laudo = $1", [id]);
    if (!result.rowCount) return res.status(404).json({ mensagem: "Teste de certificação não encontrado." });
    return res.status(204).end();
  } catch (error) {
    console.error("Erro ao excluir teste de certificação:", error);
    return res.status(500).json({ mensagem: "Não foi possível excluir o teste de certificação." });
  }
});

export default router;
