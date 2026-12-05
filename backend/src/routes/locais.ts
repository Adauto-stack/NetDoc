import { Router, type Response } from "express";
import type { PoolClient } from "pg";
import { executarComHistorico } from "../historico";
import pool from "../db";

const router = Router();

function idValido(valor: string) {
  return /^[1-9]\d*$/.test(valor) ? valor : null;
}

function responderErro(res: Response, error: unknown, operacao: string) {
  console.error(`Erro ao ${operacao} local:`, error);
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code: string }).code;
    if (code === "23505") return res.status(409).json({ mensagem: "Já existe um local com esse nome neste andar." });
    if (code === "23503") return res.status(409).json({ mensagem: "O local possui registros relacionados e não pode ser excluído." });
  }
  return res.status(500).json({ mensagem: `Não foi possível ${operacao} o local.` });
}

async function localComMesmoNome(client: PoolClient, nome: string, andar: string, idExcluir?: string) {
  await client.query(
    "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))",
    [`local:${nome}:${andar}`],
  );
  const result = await client.query(
    `SELECT EXISTS (
       SELECT 1 FROM public.locais
       WHERE nome = $1 AND andar = $2
         AND ($3::bigint IS NULL OR id <> $3::bigint)
     ) AS existe`,
    [nome, andar, idExcluir ?? null],
  );
  return result.rows[0]?.existe === true;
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
      "SELECT id::text, nome, andar, descricao, ativo FROM locais WHERE ativo = true ORDER BY andar, nome",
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
      "SELECT id::text, nome, andar, descricao, ativo FROM locais WHERE id = $1 AND ativo = true",
      [id],
    );
    if (result.rowCount === 0) return res.status(404).json({ mensagem: "Local não encontrado." });
    return res.json({ data: result.rows[0] });
  } catch (error) {
    return responderErro(res, error, "buscar");
  }
});

router.post("/", async (req, res) => {
  const { nome, andar, descricao } = req.body ?? {};
  if (typeof nome !== "string" || !nome.trim() || !["Andar 1", "Andar 2"].includes(andar)) {
    return res.status(400).json({ mensagem: "Informe o nome e selecione Andar 1 ou Andar 2." });
  }
  try {
    const data = await executarComHistorico(req, async (client, registrar) => {
      if (await localComMesmoNome(client, nome.trim(), andar)) return null;
      const result = await client.query(
        `INSERT INTO locais (nome, andar, descricao) VALUES ($1, $2, $3)
         RETURNING id::text, nome, andar, descricao, ativo`,
        [nome.trim(), andar, typeof descricao === "string" && descricao.trim() ? descricao.trim() : null],
      );
      const snapshot = await client.query("SELECT to_jsonb(l) AS snapshot FROM locais l WHERE id = $1", [result.rows[0].id]);
      await registrar({
        entidade: "local",
        entidadeId: result.rows[0].id,
        acao: "criar",
        descricao: `Criou o local ${result.rows[0].nome} (${result.rows[0].andar}).`,
        antes: null,
        depois: snapshot.rows[0].snapshot,
      });
      return result.rows[0];
    });
    if (!data) return res.status(409).json({ mensagem: "Já existe um local com esse nome neste andar." });
    return res.status(201).json({ data });
  } catch (error) {
    return responderErro(res, error, "cadastrar");
  }
});

router.put("/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensagem: "O id deve ser um inteiro positivo." });
  const { nome, andar, descricao } = req.body ?? {};
  if (typeof nome !== "string" || !nome.trim() || !["Andar 1", "Andar 2"].includes(andar)) {
    return res.status(400).json({ mensagem: "Informe o nome e selecione Andar 1 ou Andar 2." });
  }
  try {
    const resultado = await executarComHistorico(req, async (client, registrar) => {
      if (await localComMesmoNome(client, nome.trim(), andar, id)) return { tipo: "duplicado" as const };
      const anterior = await client.query("SELECT to_jsonb(l) AS snapshot FROM locais l WHERE id = $1 FOR UPDATE", [id]);
      if (!anterior.rowCount) return { tipo: "ausente" as const };
      const result = await client.query(
        `UPDATE locais SET nome = $1, andar = $2, descricao = $3 WHERE id = $4
         RETURNING id::text, nome, andar, descricao, ativo`,
        [nome.trim(), andar, typeof descricao === "string" && descricao.trim() ? descricao.trim() : null, id],
      );
      const atual = await client.query("SELECT to_jsonb(l) AS snapshot FROM locais l WHERE id = $1", [id]);
      await registrar({
        entidade: "local",
        entidadeId: id,
        acao: "editar",
        descricao: `Editou as informações do local ${result.rows[0].nome}.`,
        antes: anterior.rows[0].snapshot,
        depois: atual.rows[0].snapshot,
      });
      return { tipo: "salvo" as const, data: result.rows[0] };
    });
    if (resultado.tipo === "duplicado") return res.status(409).json({ mensagem: "Já existe um local com esse nome neste andar." });
    if (resultado.tipo === "ausente") return res.status(404).json({ mensagem: "Local não encontrado." });
    return res.json({ data: resultado.data });
  } catch (error) {
    return responderErro(res, error, "atualizar");
  }
});

router.delete("/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensagem: "O id deve ser um inteiro positivo." });
  try {
    const excluido = await executarComHistorico(req, async (client, registrar) => {
      const local = await client.query("SELECT to_jsonb(l) AS snapshot FROM locais l WHERE id = $1 FOR UPDATE", [id]);
      if (!local.rowCount) return false;
      const [racks, switches, patchPanels, pontos, dispositivos] = await Promise.all([
        client.query("SELECT to_jsonb(r) AS snapshot FROM racks r WHERE local_id = $1", [id]),
        client.query("SELECT to_jsonb(s) AS snapshot FROM switches s JOIN racks r ON r.id = s.rack_id WHERE r.local_id = $1", [id]),
        client.query("SELECT to_jsonb(p) AS snapshot FROM patch_panels p JOIN racks r ON r.id = p.rack_id WHERE r.local_id = $1", [id]),
        client.query(
          `SELECT to_jsonb(p) AS snapshot FROM pontos_rede p
           WHERE p.local_id = $1 OR p.switch_id IN (
             SELECT s.id FROM switches s JOIN racks r ON r.id = s.rack_id WHERE r.local_id = $1
           )`,
          [id],
        ),
        client.query(
          `SELECT to_jsonb(d) AS snapshot FROM dispositivos d
           WHERE d.local_id = $1 OR d.ponto_rede_id IN (
             SELECT p.id FROM pontos_rede p
             WHERE p.local_id = $1 OR p.switch_id IN (
               SELECT s.id FROM switches s JOIN racks r ON r.id = s.rack_id WHERE r.local_id = $1
             )
           )`,
          [id],
        ),
      ]);
      const snapshotArray = (result: typeof racks) => result.rows.map((row) => row.snapshot);
      const antes = {
        local: local.rows[0].snapshot,
        racks: snapshotArray(racks),
        switches: snapshotArray(switches),
        patch_panels: snapshotArray(patchPanels),
        pontos_rede: snapshotArray(pontos),
        dispositivos: snapshotArray(dispositivos),
      };
      const rackIds = racks.rows.map((row) => row.snapshot.id);
      const pointIds = pontos.rows.map((row) => row.snapshot.id);

      await client.query(
        "UPDATE racks SET local_id = NULL, ativo = false WHERE id = ANY($1::bigint[])",
        [rackIds],
      );
      await client.query(
        "UPDATE pontos_rede SET local_id = NULL, ativo = false WHERE id = ANY($1::bigint[])",
        [pointIds],
      );
      await client.query(
        `UPDATE dispositivos SET local_id = NULL, ativo = false
         WHERE local_id = $1 OR ponto_rede_id = ANY($2::bigint[])`,
        [id, pointIds],
      );
      await client.query("DELETE FROM locais WHERE id = $1", [id]);

      const capturarDepois = async (tabela: string, ids: string[]) => {
        if (ids.length === 0) return [];
        const result = await client.query(
          `SELECT to_jsonb(t) AS snapshot FROM public.${tabela} t
           WHERE id = ANY($1::bigint[]) ORDER BY id`,
          [ids],
        );
        return result.rows.map((row) => row.snapshot);
      };
      const depois = {
        local: null,
        racks: await capturarDepois("racks", rackIds),
        switches: await capturarDepois("switches", switches.rows.map((row) => row.snapshot.id)),
        patch_panels: await capturarDepois("patch_panels", patchPanels.rows.map((row) => row.snapshot.id)),
        pontos_rede: await capturarDepois("pontos_rede", pointIds),
        dispositivos: await capturarDepois("dispositivos", dispositivos.rows.map((row) => row.snapshot.id)),
      };
      await registrar({
        entidade: "local",
        entidadeId: id,
        acao: "excluir",
        descricao: `Excluiu o local ${local.rows[0].snapshot.nome}; os componentes associados foram mantidos inativos e sem local atribuído.`,
        antes,
        depois,
      });
      return true;
    });
    if (!excluido) return res.status(404).json({ mensagem: "Local não encontrado." });
    return res.status(204).end();
  } catch (error) {
    return responderErro(res, error, "excluir");
  }
});

export default router;
