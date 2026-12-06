import { Router, type Response } from "express";
import type { PoolClient } from "pg";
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

class ErroValidacaoRelacionamento extends Error {}

function podeSerAssociadoAoRack(categoria: string, tipo: string) {
  return (categoria === "final" && tipo === "Servidor") ||
    (categoria === "rede" && tipo === "Roteador");
}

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
  const localId = dados.localId == null || dados.localId === "" ? null : idValido(String(dados.localId));
  const rackId = dados.rackId == null || dados.rackId === "" ? null : idValido(String(dados.rackId));
  const pontoId = dados.pontoId == null || dados.pontoId === "" ? null : idValido(String(dados.pontoId));
  const rackPosicaoU = dados.rackPosicaoU == null || dados.rackPosicaoU === ""
    ? null
    : Number(dados.rackPosicaoU);
  const alturaU = Number(dados.alturaU ?? 1);
  const status = typeof dados.status === "string" ? dados.status : "";
  const rackPermitido = categoria !== null && podeSerAssociadoAoRack(categoria, tipo);

  if (!identificacao || identificacao.length > 120 || !categoria ||
    !TIPOS[categoria].includes(tipo) ||
    (dados.localId != null && dados.localId !== "" && !localId) ||
    (dados.rackId != null && dados.rackId !== "" && !rackId) ||
    (dados.pontoId != null && dados.pontoId !== "" && !pontoId) ||
    !Number.isInteger(alturaU) || alturaU < 1 || alturaU > 48 ||
    (rackPosicaoU !== null && (!Number.isInteger(rackPosicaoU) || rackPosicaoU < 1)) ||
    (rackId !== null && !rackPermitido) ||
    (rackId === null && rackPosicaoU !== null) ||
    !STATUS.includes(status)) return null;

  if (!localId && !rackId) return null;
  if (!rackPermitido || (categoria === "rede" && tipo === "Roteador" && rackId === null)) {
    if (rackPosicaoU !== null || alturaU !== 1) return null;
  }

  return { identificacao, categoria, tipo, localId, rackId, rackPosicaoU, alturaU, pontoId, status };
}

function responderErro(res: Response, error: unknown, operacao: string) {
  console.error(`Erro ao ${operacao} dispositivo:`, error);
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code: string }).code;
    if (code === "23505") return res.status(409).json({ mensagem: "Já existe um dispositivo com essa identificação." });
    if (code === "23503") return res.status(409).json({ mensagem: "O local ou ponto de rede relacionado não existe." });
    if (code === "23514") {
      const message = error as { message?: string };
      return res.status(400).json({
        mensagem: message.message?.includes("RACK_U:")
          ? message.message.replace(/^.*RACK_U:\s*/, "")
          : "Os dados não atendem às regras do cadastro.",
      });
    }
  }
  return res.status(500).json({ mensagem: `Não foi possível ${operacao} o dispositivo.` });
}

const CAMPOS = `d.id::text, d.identificacao, d.categoria, d.tipo,
  CASE WHEN d.rack_id IS NOT NULL THEN CASE WHEN lr.ativo THEN r.local_id::text END
    WHEN l.ativo THEN d.local_id::text END AS "localId",
  CASE WHEN d.rack_id IS NOT NULL THEN lr.nome ELSE l.nome END AS "localNome",
  CASE WHEN d.rack_id IS NOT NULL THEN lr.andar ELSE l.andar END AS "localAndar",
  d.rack_id::text AS "rackId", r.nome AS "rackNome",
  d.rack_posicao_u AS "rackPosicaoU", d.altura_u AS "alturaU",
  d.ponto_rede_id::text AS "pontoId", p.nome AS "pontoNome",
  s.nome AS "switchNome", p.porta_sw AS "portaSW", d.status, d.ativo`;
const RELACOES = `LEFT JOIN locais l ON l.id = d.local_id AND l.ativo = true
  LEFT JOIN racks r ON r.id = d.rack_id
  LEFT JOIN locais lr ON lr.id = r.local_id
  LEFT JOIN pontos_rede p ON p.id = d.ponto_rede_id
  LEFT JOIN switches s ON s.id = p.switch_id`;

async function validarRelacionamentos(
  client: PoolClient,
  dados: NonNullable<ReturnType<typeof validar>>,
) {
  let localId = dados.localId;
  if (dados.rackId) {
    if (!podeSerAssociadoAoRack(dados.categoria, dados.tipo)) return "Somente servidores e roteadores podem ser associados a um rack.";
    const rack = await client.query<{ localId: string | null; tamanhoU: number; ativo: boolean }>(
      `SELECT r.local_id::text AS "localId", r.tamanho_u AS "tamanhoU", r.ativo
       FROM racks r WHERE r.id = $1`,
      [dados.rackId],
    );
    if (!rack.rows[0]?.ativo) return "Selecione um rack ativo.";
    localId = rack.rows[0].localId;
    if (dados.alturaU > rack.rows[0].tamanhoU) {
      return `A altura não pode ultrapassar a capacidade de ${rack.rows[0].tamanhoU}U do rack.`;
    }
    if (dados.rackPosicaoU !== null &&
      (dados.rackPosicaoU > rack.rows[0].tamanhoU ||
        dados.rackPosicaoU - dados.alturaU + 1 < 1)) {
      return `A posição e a altura precisam caber entre U1 e U${rack.rows[0].tamanhoU}.`;
    }
  }
  if (localId) {
    const local = await client.query("SELECT ativo FROM locais WHERE id = $1", [localId]);
    if (!local.rows[0]?.ativo) return "Selecione um local ativo.";
  } else if (!dados.rackId) {
    return "Selecione um local ativo.";
  }
  if (dados.pontoId) {
    const ponto = await client.query(
      `SELECT 1 FROM pontos_rede
       WHERE id = $1 AND local_id = $2 AND ativo = true`,
      [dados.pontoId, localId],
    );
    if (!localId || ponto.rowCount === 0) return "O ponto de rede precisa estar ativo e pertencer ao local selecionado.";
  }
  return { ...dados, localId };
}

router.get("/", async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${CAMPOS}
       FROM dispositivos d
       ${RELACOES}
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
    const data = await executarComHistorico(req, async (client, registrar) => {
      const dadosValidados = await validarRelacionamentos(client, dados);
      if (typeof dadosValidados === "string") throw new ErroValidacaoRelacionamento(dadosValidados);
      const result = await client.query(
        `INSERT INTO dispositivos
          (identificacao, categoria, tipo, local_id, rack_id, rack_posicao_u, altura_u, ponto_rede_id, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id::text`,
        [dados.identificacao, dados.categoria, dados.tipo, dadosValidados.localId,
          dados.rackId, dados.rackPosicaoU, dados.alturaU, dados.pontoId, dados.status],
      );
      const snapshot = await client.query("SELECT to_jsonb(d) AS snapshot FROM dispositivos d WHERE id = $1", [result.rows[0].id]);
      await registrar({
        entidade: "dispositivo", entidadeId: result.rows[0].id, acao: "criar",
        descricao: `Cadastrou o dispositivo ${dados.identificacao}.`,
        antes: null, depois: snapshot.rows[0].snapshot,
      });
      const dispositivo = await client.query(
        `SELECT ${CAMPOS}
         FROM dispositivos d ${RELACOES} WHERE d.id = $1`,
        [result.rows[0].id],
      );
      return dispositivo.rows[0];
    });
    return res.status(201).json({ data });
  } catch (error) {
    if (error instanceof ErroValidacaoRelacionamento) {
      return res.status(400).json({ mensagem: error.message });
    }
    return responderErro(res, error, "cadastrar");
  }
});

router.put("/:id", exigirCargos("administrador", "gerente"), async (req, res) => {
  const id = typeof req.params.id === "string" ? idValido(req.params.id) : null;
  if (!id) return res.status(400).json({ mensagem: "Identificador do dispositivo inválido." });
  const dados = validar(req.body);
  if (!dados) return res.status(400).json({ mensagem: "Preencha os dados do dispositivo corretamente." });
  try {
    const data = await executarComHistorico(req, async (client, registrar) => {
      const anterior = await client.query("SELECT to_jsonb(d) AS snapshot FROM dispositivos d WHERE id = $1 FOR UPDATE", [id]);
      if (!anterior.rowCount) return null;
      const dadosValidados = await validarRelacionamentos(client, dados);
      if (typeof dadosValidados === "string") throw new ErroValidacaoRelacionamento(dadosValidados);
      await client.query(
        `UPDATE dispositivos SET identificacao = $1, categoria = $2, tipo = $3,
          local_id = $4, rack_id = $5, rack_posicao_u = $6, altura_u = $7,
          ponto_rede_id = $8, status = $9, atualizado_em = now()
         WHERE id = $10`,
        [dados.identificacao, dados.categoria, dados.tipo, dadosValidados.localId,
          dados.rackId, dados.rackPosicaoU, dados.alturaU, dados.pontoId, dados.status, id],
      );
      const atual = await client.query("SELECT to_jsonb(d) AS snapshot FROM dispositivos d WHERE id = $1", [id]);
      await registrar({
        entidade: "dispositivo", entidadeId: id, acao: "editar",
        descricao: `Editou as informações do dispositivo ${dados.identificacao}.`,
        antes: anterior.rows[0].snapshot, depois: atual.rows[0].snapshot,
      });
      const dispositivo = await client.query(
        `SELECT ${CAMPOS}
         FROM dispositivos d ${RELACOES} WHERE d.id = $1`,
        [id],
      );
      return dispositivo.rows[0];
    });
    if (!data) return res.status(404).json({ mensagem: "Dispositivo não encontrado." });
    return res.json({ data });
  } catch (error) {
    if (error instanceof ErroValidacaoRelacionamento) {
      return res.status(400).json({ mensagem: error.message });
    }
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
