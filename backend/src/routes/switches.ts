import { Router, type Response } from "express";
import { executarComHistorico } from "../historico";
import pool from "../db";

const router = Router();
const STATUS = ["Online", "Manutenção", "Offline"];

function idValido(valor: string) {
  return /^[1-9]\d*$/.test(valor) ? valor : null;
}

function responderErro(res: Response, error: unknown, operacao: string) {
  console.error(`Erro ao ${operacao} switch:`, error);
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code: string }).code;
    const message = "message" in error && typeof error.message === "string" ? error.message : "";
    if (message.startsWith("RACK_U:")) return res.status(409).json({ mensagem: message.slice("RACK_U:".length).trim() });
    if (code === "23505") return res.status(409).json({ mensagem: "Nome ou endereço IP já cadastrado." });
    if (code === "23503") return res.status(409).json({ mensagem: "O switch possui registros relacionados inválidos." });
    if (code === "22P02") return res.status(400).json({ mensagem: "Informe um endereço IP válido." });
    if (code === "23514") return res.status(400).json({ mensagem: "Os dados informados não atendem às regras do cadastro." });
  }
  return res.status(500).json({ mensagem: `Não foi possível ${operacao} o switch.` });
}

function validar(body: unknown) {
  if (typeof body !== "object" || body === null) return null;
  const dados = body as Record<string, unknown>;
  const nome = typeof dados.nome === "string" ? dados.nome.trim() : "";
  const modelo = typeof dados.modelo === "string" ? dados.modelo.trim() : "";
  const rackId = idValido(String(dados.rackId ?? ""));
  const ip = typeof dados.ip === "string" ? dados.ip.trim() : "";
  const uplink = typeof dados.uplink === "string" ? dados.uplink.trim() : "";
  const portasTotal = Number(dados.portasTotal);
  const status = typeof dados.status === "string" ? dados.status : "";
  const rackPosicaoU =
    dados.rackPosicaoU === undefined || dados.rackPosicaoU === null || dados.rackPosicaoU === ""
      ? null
      : Number(dados.rackPosicaoU);
  const alturaU = dados.alturaU === undefined ? 1 : Number(dados.alturaU);
  if (!nome || !modelo || !rackId || !ip || !uplink || !Number.isInteger(portasTotal) || portasTotal < 1 || !STATUS.includes(status)) return null;
  if ((rackPosicaoU !== null && (!Number.isInteger(rackPosicaoU) || rackPosicaoU < 1)) ||
    !Number.isInteger(alturaU) || alturaU < 1) return null;
  return { nome, modelo, rackId, ip, uplink, portasTotal, status, rackPosicaoU, alturaU };
}

async function rackAtivo(rackId: string) {
  const result = await pool.query("SELECT ativo FROM racks WHERE id = $1", [rackId]);
  return result.rows[0]?.ativo === true;
}

router.get("/", async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT s.id::text, s.nome, s.modelo, s.rack_id::text AS "rackId",
        s.rack_posicao_u AS "rackPosicaoU", s.altura_u AS "alturaU",
        host(s.ip) AS ip, s.uplink, s.portas_total AS "portasTotal", s.status, s.ativo
       FROM switches s ORDER BY s.nome`,
    );
    return res.json({ data: result.rows });
  } catch (error) {
    return responderErro(res, error, "listar");
  }
});

router.post("/", async (req, res) => {
  const dados = validar(req.body);
  if (!dados) return res.status(400).json({ mensagem: "Preencha os dados do switch corretamente." });
  try {
    if (!(await rackAtivo(dados.rackId))) return res.status(400).json({ mensagem: "Associe o switch a um rack ativo." });
    const data = await executarComHistorico(req, async (client, registrar) => {
      const result = await client.query(
        `INSERT INTO switches (nome, modelo, rack_id, ip, uplink, portas_total, status, rack_posicao_u, altura_u)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id::text, nome, modelo, rack_id::text AS "rackId", host(ip) AS ip,
           rack_posicao_u AS "rackPosicaoU", altura_u AS "alturaU",
           uplink, portas_total AS "portasTotal", status, ativo`,
        [dados.nome, dados.modelo, dados.rackId, dados.ip, dados.uplink, dados.portasTotal, dados.status, dados.rackPosicaoU, dados.alturaU],
      );
      const snapshot = await client.query("SELECT to_jsonb(s) AS snapshot FROM switches s WHERE id = $1", [result.rows[0].id]);
      await registrar({
        entidade: "switch", entidadeId: result.rows[0].id, acao: "criar",
        descricao: `Cadastrou o switch ${result.rows[0].nome}.`,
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
  if (!id) return res.status(400).json({ mensagem: "Identificador de switch inválido." });
  const dados = validar(req.body);
  if (!dados) return res.status(400).json({ mensagem: "Preencha os dados do switch corretamente." });
  try {
    if (!(await rackAtivo(dados.rackId))) return res.status(400).json({ mensagem: "Associe o switch a um rack ativo." });
    const data = await executarComHistorico(req, async (client, registrar) => {
      const anterior = await client.query("SELECT to_jsonb(s) AS snapshot FROM switches s WHERE id = $1 FOR UPDATE", [id]);
      if (!anterior.rowCount) return null;
      const result = await client.query(
        `UPDATE switches SET nome = $1, modelo = $2, rack_id = $3, ip = $4,
          uplink = $5, portas_total = $6, status = $7, rack_posicao_u = $8, altura_u = $9 WHERE id = $10
         RETURNING id::text, nome, modelo, rack_id::text AS "rackId", host(ip) AS ip,
           rack_posicao_u AS "rackPosicaoU", altura_u AS "alturaU",
           uplink, portas_total AS "portasTotal", status, ativo`,
        [dados.nome, dados.modelo, dados.rackId, dados.ip, dados.uplink, dados.portasTotal, dados.status, dados.rackPosicaoU, dados.alturaU, id],
      );
      const atual = await client.query("SELECT to_jsonb(s) AS snapshot FROM switches s WHERE id = $1", [id]);
      await registrar({
        entidade: "switch", entidadeId: id, acao: "editar",
        descricao: `Editou as informações do switch ${result.rows[0].nome}.`,
        antes: anterior.rows[0].snapshot, depois: atual.rows[0].snapshot,
      });
      return result.rows[0];
    });
    if (!data) return res.status(404).json({ mensagem: "Switch não encontrado." });
    return res.json({ data });
  } catch (error) {
    return responderErro(res, error, "atualizar");
  }
});

router.delete("/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensagem: "Identificador de switch inválido." });
  try {
    const deleted = await executarComHistorico(req, async (client, registrar) => {
      const snapshot = await client.query("SELECT to_jsonb(s) AS snapshot FROM switches s WHERE id = $1 FOR UPDATE", [id]);
      if (!snapshot.rowCount) return { state: "missing" as const };
      const dependencias = await client.query("SELECT count(*) FROM pontos_rede WHERE switch_id = $1", [id]);
      const count = Number(dependencias.rows[0].count);
      if (count > 0) return { state: "blocked" as const, count };
      await client.query("DELETE FROM switches WHERE id = $1", [id]);
      await registrar({
        entidade: "switch", entidadeId: id, acao: "excluir",
        descricao: `Excluiu o switch ${snapshot.rows[0].snapshot.nome}.`,
        antes: snapshot.rows[0].snapshot, depois: null,
      });
      return { state: "deleted" as const };
    });
    if (deleted.state === "missing") return res.status(404).json({ mensagem: "Switch não encontrado." });
    if (deleted.state === "blocked") return res.status(409).json({ mensagem: `Não é possível excluir: há ${deleted.count} ponto(s) de rede associado(s) a este switch.` });
    return res.status(204).end();
  } catch (error) {
    return responderErro(res, error, "excluir");
  }
});

export default router;
