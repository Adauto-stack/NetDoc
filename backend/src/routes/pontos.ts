import { Router, type Response } from "express";
import { executarComHistorico } from "../historico";
import pool from "../db";

const router = Router();
const CATEGORIAS = ["Cat5e", "Cat6", "Cat6A"];
const STATUS = ["Ativo", "Inativo", "Defeito", "Reservado"];

function idValido(valor: string) {
  return /^[1-9]\d*$/.test(valor) ? valor : null;
}

function idOpcional(valor: unknown) {
  if (valor === undefined || valor === null || valor === "") return { valido: true, id: null };
  const id = idValido(String(valor));
  return { valido: id !== null, id };
}

function portaOpcional(valor: unknown) {
  if (valor === undefined || valor === null || valor === "") return { valido: true, porta: null };
  const porta = Number(valor);
  return { valido: Number.isInteger(porta) && porta > 0, porta };
}

function responderErro(res: Response, error: unknown, operacao: string) {
  console.error(`Erro ao ${operacao} ponto de rede:`, error);
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code: string }).code;
    const message = "message" in error && typeof error.message === "string" ? error.message : "";
    if (message.startsWith("CABEAMENTO:")) return res.status(409).json({ mensagem: message.slice("CABEAMENTO:".length).trim() });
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
  const patchPanel = idOpcional(dados.patchPanelId);
  const portaPatch = portaOpcional(dados.portaPP);
  const sw = idOpcional(dados.switchId);
  const portaSwitch = portaOpcional(dados.portaSW);
  const categoria = typeof dados.categoria === "string" ? dados.categoria : "";
  const status = typeof dados.status === "string" ? dados.status : "";
  if (!nome || !localId || !patchPanel.valido || !portaPatch.valido ||
    !sw.valido || !portaSwitch.valido ||
    (patchPanel.id === null) !== (portaPatch.porta === null) ||
    (sw.id === null) !== (portaSwitch.porta === null) ||
    !CATEGORIAS.includes(categoria) || !STATUS.includes(status)) return null;
  return {
    nome,
    localId,
    patchPanelId: patchPanel.id,
    portaPP: portaPatch.porta,
    switchId: sw.id,
    portaSW: portaSwitch.porta,
    categoria,
    status,
  };
}

async function relacionamentosAtivos(dados: NonNullable<ReturnType<typeof validar>>) {
  const result = await pool.query(
    `SELECT
      (SELECT ativo FROM locais WHERE id = $1) AS local_ativo,
      (SELECT ativo FROM patch_panels WHERE id = $2) AS patch_panel_ativo,
      (SELECT ativo FROM switches WHERE id = $3) AS switch_ativo`,
    [dados.localId, dados.patchPanelId, dados.switchId],
  );
  const row = result.rows[0];
  if (row.local_ativo !== true) return "Associe o ponto a um local ativo.";
  if (dados.patchPanelId !== null && row.patch_panel_ativo !== true) return "Associe o ponto a um patch panel ativo.";
  if (dados.switchId !== null && row.switch_ativo !== true) return "Associe o ponto a um switch ativo.";
  return null;
}

const CAMPOS = `id::text, nome, local_id::text AS "localId",
  patch_panel_id::text AS "patchPanelId", porta_pp AS "portaPP",
  switch_id::text AS "switchId", porta_sw AS "portaSW", categoria, status, ativo`;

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
    const erroRelacao = await relacionamentosAtivos(dados);
    if (erroRelacao) return res.status(400).json({ mensagem: erroRelacao });
    const data = await executarComHistorico(req, async (client, registrar) => {
      const result = await client.query(
        `INSERT INTO pontos_rede (nome, local_id, patch_panel_id, porta_pp, switch_id, porta_sw, categoria, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING ${CAMPOS}`,
        [dados.nome, dados.localId, dados.patchPanelId, dados.portaPP, dados.switchId, dados.portaSW, dados.categoria, dados.status],
      );
      const snapshot = await client.query("SELECT to_jsonb(p) AS snapshot FROM pontos_rede p WHERE id = $1", [result.rows[0].id]);
      await registrar({
        entidade: "ponto_rede", entidadeId: result.rows[0].id, acao: "criar",
        descricao: `Cadastrou o ponto de rede ${result.rows[0].nome}.`,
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
  if (!id) return res.status(400).json({ mensagem: "Identificador do ponto inválido." });
  const dados = validar(req.body);
  if (!dados) return res.status(400).json({ mensagem: "Preencha os dados do ponto de rede corretamente." });
  try {
    const erroRelacao = await relacionamentosAtivos(dados);
    if (erroRelacao) return res.status(400).json({ mensagem: erroRelacao });
    const data = await executarComHistorico(req, async (client, registrar) => {
      const anterior = await client.query("SELECT to_jsonb(p) AS snapshot FROM pontos_rede p WHERE id = $1 FOR UPDATE", [id]);
      if (!anterior.rowCount) return null;
      const result = await client.query(
        `UPDATE pontos_rede SET nome = $1, local_id = $2, patch_panel_id = $3, porta_pp = $4,
          switch_id = $5, porta_sw = $6, categoria = $7, status = $8 WHERE id = $9
         RETURNING ${CAMPOS}`,
        [dados.nome, dados.localId, dados.patchPanelId, dados.portaPP, dados.switchId, dados.portaSW, dados.categoria, dados.status, id],
      );
      const atual = await client.query("SELECT to_jsonb(p) AS snapshot FROM pontos_rede p WHERE id = $1", [id]);
      await registrar({
        entidade: "ponto_rede", entidadeId: id, acao: "editar",
        descricao: `Editou as informações do ponto de rede ${result.rows[0].nome}.`,
        antes: anterior.rows[0].snapshot, depois: atual.rows[0].snapshot,
      });
      return result.rows[0];
    });
    if (!data) return res.status(404).json({ mensagem: "Ponto de rede não encontrado." });
    return res.json({ data });
  } catch (error) {
    return responderErro(res, error, "atualizar");
  }
});

router.delete("/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensagem: "Identificador do ponto inválido." });
  try {
    const deleted = await executarComHistorico(req, async (client, registrar) => {
      const snapshot = await client.query("SELECT to_jsonb(p) AS snapshot FROM pontos_rede p WHERE id = $1 FOR UPDATE", [id]);
      if (!snapshot.rowCount) return { state: "missing" as const };
      const dependencias = await client.query("SELECT count(*) FROM testes_certificacao WHERE ponto_id = $1", [id]);
      const cabos = await client.query(
        `SELECT count(*) FROM cabos
         WHERE ponto_rede_id = $1 OR origem_ponto_id = $1 OR destino_ponto_id = $1`,
        [id],
      );
      const laudosCount = Number(dependencias.rows[0].count);
      const cabosCount = Number(cabos.rows[0].count);
      if (laudosCount > 0 || cabosCount > 0) return { state: "blocked" as const, laudosCount, cabosCount };
      await client.query("DELETE FROM pontos_rede WHERE id = $1", [id]);
      await registrar({
        entidade: "ponto_rede", entidadeId: id, acao: "excluir",
        descricao: `Excluiu o ponto de rede ${snapshot.rows[0].snapshot.nome}.`,
        antes: snapshot.rows[0].snapshot, depois: null,
      });
      return { state: "deleted" as const };
    });
    if (deleted.state === "missing") return res.status(404).json({ mensagem: "Ponto de rede não encontrado." });
    if (deleted.state === "blocked") {
      const motivos = [
        deleted.laudosCount > 0 && `${deleted.laudosCount} laudo(s) de certificação`,
        deleted.cabosCount > 0 && `${deleted.cabosCount} registro(s) de cabeamento`,
      ].filter(Boolean);
      return res.status(409).json({ mensagem: `Não é possível excluir: este ponto possui ${motivos.join(" e ")} associados.` });
    }
    return res.status(204).end();
  } catch (error) {
    return responderErro(res, error, "excluir");
  }
});

export default router;
