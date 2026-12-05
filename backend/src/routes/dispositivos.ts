import { Router, type Response } from "express";
import { exigirCargos } from "../auth";
import { executarComHistorico } from "../historico";
import pool from "../db";

const router = Router();
const CATEGORIAS = ["final", "rede"] as const;
const TIPOS: Record<(typeof CATEGORIAS)[number], string[]> = {
  final: ["Computador", "Impressora", "Servidor", "Outro"],
  rede: ["Access Point", "Roteador", "Outro"],
};
const STATUS = ["Ativo", "Inativo", "Manutenção"];

function idValido(valor: string) {
  return /^[1-9]\d*$/.test(valor) ? valor : null;
}

function validar(body: unknown) {
  if (typeof body !== "object" || body === null) return null;
  const dados = body as Record<string, unknown>;
  const identificacao = typeof dados.identificacao === "string" ? dados.identificacao.trim() : "";
  const categoria = typeof dados.categoria === "string" && CATEGORIAS.includes(dados.categoria as (typeof CATEGORIAS)[number])
    ? dados.categoria as (typeof CATEGORIAS)[number]
    : null;
  const tipo = typeof dados.tipo === "string" ? dados.tipo : "";
  const localId = idValido(String(dados.localId ?? ""));
  const pontoId = dados.pontoId == null || dados.pontoId === "" ? null : idValido(String(dados.pontoId));
  const status = typeof dados.status === "string" ? dados.status : "";

  if (!identificacao || identificacao.length > 120 || !categoria ||
    !TIPOS[categoria].includes(tipo) || !localId ||
    (dados.pontoId != null && dados.pontoId !== "" && !pontoId) ||
    !STATUS.includes(status)) return null;

  return { identificacao, categoria, tipo, localId, pontoId, status };
}

function responderErro(res: Response, error: unknown, operacao: string) {
  console.error(`Erro ao ${operacao} dispositivo:`, error);
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code: string }).code;
    if (code === "23505") return res.status(409).json({ mensagem: "Já existe um dispositivo com essa identificação." });
    if (code === "23503") return res.status(409).json({ mensagem: "O local ou ponto de rede relacionado não existe." });
    if (code === "23514") return res.status(400).json({ mensagem: "Os dados não atendem às regras do cadastro." });
  }
  return res.status(500).json({ mensagem: `Não foi possível ${operacao} o dispositivo.` });
}

const CAMPOS = `d.id::text, d.identificacao, d.categoria, d.tipo,
  CASE WHEN l.ativo THEN d.local_id::text END AS "localId",
  l.nome AS "localNome", l.bloco AS "localBloco",
  d.ponto_rede_id::text AS "pontoId", p.nome AS "pontoNome",
  s.nome AS "switchNome", p.porta_sw AS "portaSW", d.status, d.ativo`;

async function validarRelacionamentos(localId: string, pontoId: string | null) {
  const local = await pool.query("SELECT ativo FROM locais WHERE id = $1", [localId]);
  if (!local.rows[0]?.ativo) return "Selecione um local ativo.";
  if (pontoId) {
    const ponto = await pool.query(
      "SELECT 1 FROM pontos_rede WHERE id = $1 AND local_id = $2 AND ativo = true",
      [pontoId, localId],
    );
    if (ponto.rowCount === 0) return "O ponto de rede precisa estar ativo e pertencer ao local selecionado.";
  }
  return null;
}

router.get("/", async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${CAMPOS}
       FROM dispositivos d
       LEFT JOIN locais l ON l.id = d.local_id AND l.ativo = true
       LEFT JOIN pontos_rede p ON p.id = d.ponto_rede_id
       LEFT JOIN switches s ON s.id = p.switch_id
       ORDER BY d.categoria, d.identificacao`,
    );
    return res.json({ data: result.rows });
  } catch (error) {
    return responderErro(res, error, "listar");
  }
});

router.post("/", exigirCargos("administrador", "gerente"), async (req, res) => {
  const dados = validar(req.body);
  if (!dados) return res.status(400).json({ mensagem: "Preencha os dados do dispositivo corretamente." });
  try {
    const erroRelacao = await validarRelacionamentos(dados.localId, dados.pontoId);
    if (erroRelacao) return res.status(400).json({ mensagem: erroRelacao });
    const data = await executarComHistorico(req, async (client, registrar) => {
      const result = await client.query(
        `INSERT INTO dispositivos (identificacao, categoria, tipo, local_id, ponto_rede_id, status)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id::text`,
        [dados.identificacao, dados.categoria, dados.tipo, dados.localId, dados.pontoId, dados.status],
      );
      const snapshot = await client.query("SELECT to_jsonb(d) AS snapshot FROM dispositivos d WHERE id = $1", [result.rows[0].id]);
      await registrar({
        entidade: "dispositivo", entidadeId: result.rows[0].id, acao: "criar",
        descricao: `Cadastrou o dispositivo ${dados.identificacao}.`,
        antes: null, depois: snapshot.rows[0].snapshot,
      });
      const dispositivo = await client.query(
        `SELECT ${CAMPOS}
         FROM dispositivos d LEFT JOIN locais l ON l.id = d.local_id AND l.ativo = true
         LEFT JOIN pontos_rede p ON p.id = d.ponto_rede_id
         LEFT JOIN switches s ON s.id = p.switch_id WHERE d.id = $1`,
        [result.rows[0].id],
      );
      return dispositivo.rows[0];
    });
    return res.status(201).json({ data });
  } catch (error) {
    return responderErro(res, error, "cadastrar");
  }
});

router.put("/:id", exigirCargos("administrador", "gerente"), async (req, res) => {
  const id = typeof req.params.id === "string" ? idValido(req.params.id) : null;
  if (!id) return res.status(400).json({ mensagem: "Identificador do dispositivo inválido." });
  const dados = validar(req.body);
  if (!dados) return res.status(400).json({ mensagem: "Preencha os dados do dispositivo corretamente." });
  try {
    const erroRelacao = await validarRelacionamentos(dados.localId, dados.pontoId);
    if (erroRelacao) return res.status(400).json({ mensagem: erroRelacao });
    const data = await executarComHistorico(req, async (client, registrar) => {
      const anterior = await client.query("SELECT to_jsonb(d) AS snapshot FROM dispositivos d WHERE id = $1 FOR UPDATE", [id]);
      if (!anterior.rowCount) return null;
      await client.query(
        `UPDATE dispositivos SET identificacao = $1, categoria = $2, tipo = $3,
          local_id = $4, ponto_rede_id = $5, status = $6, atualizado_em = now()
         WHERE id = $7`,
        [dados.identificacao, dados.categoria, dados.tipo, dados.localId, dados.pontoId, dados.status, id],
      );
      const atual = await client.query("SELECT to_jsonb(d) AS snapshot FROM dispositivos d WHERE id = $1", [id]);
      await registrar({
        entidade: "dispositivo", entidadeId: id, acao: "editar",
        descricao: `Editou as informações do dispositivo ${dados.identificacao}.`,
        antes: anterior.rows[0].snapshot, depois: atual.rows[0].snapshot,
      });
      const dispositivo = await client.query(
        `SELECT ${CAMPOS}
         FROM dispositivos d LEFT JOIN locais l ON l.id = d.local_id AND l.ativo = true
         LEFT JOIN pontos_rede p ON p.id = d.ponto_rede_id
         LEFT JOIN switches s ON s.id = p.switch_id WHERE d.id = $1`,
        [id],
      );
      return dispositivo.rows[0];
    });
    if (!data) return res.status(404).json({ mensagem: "Dispositivo não encontrado." });
    return res.json({ data });
  } catch (error) {
    return responderErro(res, error, "atualizar");
  }
});

router.delete("/:id", exigirCargos("administrador", "gerente"), async (req, res) => {
  const id = typeof req.params.id === "string" ? idValido(req.params.id) : null;
  if (!id) return res.status(400).json({ mensagem: "Identificador do dispositivo inválido." });
  try {
    const deleted = await executarComHistorico(req, async (client, registrar) => {
      const snapshot = await client.query("SELECT to_jsonb(d) AS snapshot FROM dispositivos d WHERE id = $1 FOR UPDATE", [id]);
      if (!snapshot.rowCount) return false;
      await client.query("DELETE FROM dispositivos WHERE id = $1", [id]);
      await registrar({
        entidade: "dispositivo", entidadeId: id, acao: "excluir",
        descricao: `Excluiu o dispositivo ${snapshot.rows[0].snapshot.identificacao}.`,
        antes: snapshot.rows[0].snapshot, depois: null,
      });
      return true;
    });
    if (!deleted) return res.status(404).json({ mensagem: "Dispositivo não encontrado." });
    return res.status(204).end();
  } catch (error) {
    return responderErro(res, error, "excluir");
  }
});

export default router;
