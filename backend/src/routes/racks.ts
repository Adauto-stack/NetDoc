import { Router, type Response } from "express";
import { executarComHistorico } from "../historico";
import pool from "../db";

const router = Router();
const TAMANHOS_RACK_U = [4, 6, 8, 9, 12, 16, 20, 24, 27, 32, 36, 42, 44, 45, 47, 48];

function idValido(valor: string) {
  return /^[1-9]\d*$/.test(valor) ? valor : null;
}

function responderErro(res: Response, error: unknown, operacao: string) {
  console.error(`Erro ao ${operacao} rack:`, error);
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code: string }).code;
    const message = "message" in error && typeof error.message === "string" ? error.message : "";
    if (message.startsWith("RACK_U:")) return res.status(409).json({ mensagem: message.slice("RACK_U:".length).trim() });
    if (code === "23505") return res.status(409).json({ mensagem: "Já existe um rack com essa identificação." });
    if (code === "23503") return res.status(409).json({ mensagem: "O rack possui equipamentos ou registros relacionados e não pode ser excluído." });
    if (code === "23514") return res.status(400).json({ mensagem: "O tamanho do rack deve usar um valor padronizado e preservar a ocupação existente." });
  }
  return res.status(500).json({ mensagem: `Não foi possível ${operacao} o rack.` });
}

function validarDados(body: unknown) {
  if (typeof body !== "object" || body === null) return null;
  const dados = body as Record<string, unknown>;
  const nome = typeof dados.nome === "string" ? dados.nome.trim() : "";
  const localId = idValido(String(dados.localId ?? ""));
  const tamanhoU = Number(dados.tamanhoU);
  const temperatura =
    dados.temperatura === "" || dados.temperatura === null || dados.temperatura === undefined
      ? null
      : Number(dados.temperatura);
  if (!nome || !localId || !Number.isInteger(tamanhoU) || !TAMANHOS_RACK_U.includes(tamanhoU)) return null;
  if (temperatura !== null && (!Number.isFinite(temperatura) || temperatura < -999.9 || temperatura > 999.9)) return null;
  return { nome, localId, tamanhoU, temperatura };
}

router.get("/", async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.id::text, r.nome,
        CASE WHEN l.ativo THEN r.local_id::text END AS "localId",
        r.tamanho_u AS "tamanhoU",
        r.temperatura, r.ativo, l.nome AS "localNome", l.andar AS "localAndar"
       FROM racks r LEFT JOIN locais l ON l.id = r.local_id AND l.ativo = true
       ORDER BY l.andar NULLS LAST, l.nome NULLS LAST, r.nome`,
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
      `SELECT r.id::text, r.nome,
        CASE WHEN l.ativo THEN r.local_id::text END AS "localId",
        r.tamanho_u AS "tamanhoU", r.temperatura, r.ativo
       FROM racks r LEFT JOIN locais l ON l.id = r.local_id AND l.ativo = true
       WHERE r.id = $1`,
      [id],
    );
    if (result.rowCount === 0) return res.status(404).json({ mensagem: "Rack não encontrado." });
    return res.json({ data: result.rows[0] });
  } catch (error) {
    return responderErro(res, error, "buscar");
  }
});

router.post("/", async (req, res) => {
  const dados = validarDados(req.body);
  if (!dados) return res.status(400).json({ mensagem: `Informe identificação e local, e escolha um tamanho padronizado: ${TAMANHOS_RACK_U.join(", ")}U.` });
  try {
    const local = await pool.query("SELECT ativo FROM locais WHERE id = $1", [dados.localId]);
    if (!local.rows[0]?.ativo) return res.status(400).json({ mensagem: "Associe o rack a um local ativo." });
    const data = await executarComHistorico(req, async (client, registrar) => {
      const result = await client.query(
        `INSERT INTO racks (nome, local_id, tamanho_u, temperatura)
         VALUES ($1, $2, $3, $4)
         RETURNING id::text, nome, local_id::text AS "localId", tamanho_u AS "tamanhoU", temperatura, ativo`,
        [dados.nome, dados.localId, dados.tamanhoU, dados.temperatura],
      );
      const snapshot = await client.query("SELECT to_jsonb(r) AS snapshot FROM racks r WHERE id = $1", [result.rows[0].id]);
      await registrar({
        entidade: "rack", entidadeId: result.rows[0].id, acao: "criar",
        descricao: `Cadastrou o rack ${result.rows[0].nome}.`,
        antes: null, depois: snapshot.rows[0].snapshot,
      });
      return result.rows[0];
    });
    return res.status(201).json({ data });
  } catch (error) {
    return responderErro(res, error, "cadastrar");
  }
});

router.put("/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensagem: "O id deve ser um inteiro positivo." });
  const dados = validarDados(req.body);
  if (!dados) return res.status(400).json({ mensagem: `Informe identificação e local, e escolha um tamanho padronizado: ${TAMANHOS_RACK_U.join(", ")}U.` });
  try {
    const local = await pool.query("SELECT ativo FROM locais WHERE id = $1", [dados.localId]);
    if (!local.rows[0]?.ativo) return res.status(400).json({ mensagem: "Associe o rack a um local ativo." });
    const data = await executarComHistorico(req, async (client, registrar) => {
      const anterior = await client.query("SELECT to_jsonb(r) AS snapshot FROM racks r WHERE id = $1 FOR UPDATE", [id]);
      if (!anterior.rowCount) return null;
      const result = await client.query(
        `UPDATE racks SET nome = $1, local_id = $2, tamanho_u = $3, temperatura = $4
         WHERE id = $5
         RETURNING id::text, nome, local_id::text AS "localId", tamanho_u AS "tamanhoU", temperatura, ativo`,
        [dados.nome, dados.localId, dados.tamanhoU, dados.temperatura, id],
      );
      const atual = await client.query("SELECT to_jsonb(r) AS snapshot FROM racks r WHERE id = $1", [id]);
      await registrar({
        entidade: "rack", entidadeId: id, acao: "editar",
        descricao: `Editou as informações do rack ${result.rows[0].nome}.`,
        antes: anterior.rows[0].snapshot, depois: atual.rows[0].snapshot,
      });
      return result.rows[0];
    });
    if (!data) return res.status(404).json({ mensagem: "Rack não encontrado." });
    return res.json({ data });
  } catch (error) {
    return responderErro(res, error, "atualizar");
  }
});

router.delete("/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensagem: "O id deve ser um inteiro positivo." });
  try {
    const deleted = await executarComHistorico(req, async (client, registrar) => {
      const rack = await client.query("SELECT to_jsonb(r) AS snapshot FROM racks r WHERE id = $1 FOR UPDATE", [id]);
      if (!rack.rowCount) return "missing";
      const dependencias = await client.query(
        `SELECT (SELECT count(*) FROM switches WHERE rack_id = $1) AS switches,
          (SELECT count(*) FROM patch_panels WHERE rack_id = $1) AS patch_panels`,
        [id],
      );
      const counts = dependencias.rows[0] as Record<string, string>;
      const relacionados = [
        Number(counts.switches) > 0 && `${counts.switches} switch(es)`,
        Number(counts.patch_panels) > 0 && `${counts.patch_panels} patch panel(s)`,
      ].filter(Boolean);
      if (relacionados.length) return relacionados.join(" e ");
      await client.query("DELETE FROM racks WHERE id = $1", [id]);
      await registrar({
        entidade: "rack", entidadeId: id, acao: "excluir",
        descricao: `Excluiu o rack ${rack.rows[0].snapshot.nome}.`,
        antes: rack.rows[0].snapshot, depois: null,
      });
      return "deleted";
    });
    if (deleted === "missing") return res.status(404).json({ mensagem: "Rack não encontrado." });
    if (deleted !== "deleted") {
      return res.status(409).json({
        mensagem: `Não é possível excluir: este rack possui ${deleted}. Remova ou reassocie os equipamentos primeiro.`,
      });
    }
    return res.status(204).end();
  } catch (error) {
    return responderErro(res, error, "excluir");
  }
});

export default router;
