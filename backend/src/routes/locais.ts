import { Router, type Response } from "express";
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
      "SELECT id::text, nome, bloco, descricao, ativo FROM locais ORDER BY bloco, nome",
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
      "SELECT id::text, nome, bloco, descricao, ativo FROM locais WHERE id = $1",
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
    const data = await executarComHistorico(req, async (client, registrar) => {
      const result = await client.query(
        `INSERT INTO locais (nome, bloco, descricao) VALUES ($1, $2, $3)
         RETURNING id::text, nome, bloco, descricao, ativo`,
        [nome.trim(), bloco.trim(), typeof descricao === "string" && descricao.trim() ? descricao.trim() : null],
      );
      const snapshot = await client.query("SELECT to_jsonb(l) AS snapshot FROM locais l WHERE id = $1", [result.rows[0].id]);
      await registrar({
        entidade: "local",
        entidadeId: result.rows[0].id,
        acao: "criar",
        descricao: `Criou o local ${result.rows[0].nome} (${result.rows[0].bloco}).`,
        antes: null,
        depois: snapshot.rows[0].snapshot,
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
  const { nome, bloco, descricao } = req.body ?? {};
  if (typeof nome !== "string" || !nome.trim() || typeof bloco !== "string" || !bloco.trim()) {
    return res.status(400).json({ mensagem: "Informe o nome e o bloco do local." });
  }
  try {
    const data = await executarComHistorico(req, async (client, registrar) => {
      const anterior = await client.query("SELECT to_jsonb(l) AS snapshot FROM locais l WHERE id = $1 FOR UPDATE", [id]);
      if (!anterior.rowCount) return null;
      const result = await client.query(
        `UPDATE locais SET nome = $1, bloco = $2, descricao = $3 WHERE id = $4
         RETURNING id::text, nome, bloco, descricao, ativo`,
        [nome.trim(), bloco.trim(), typeof descricao === "string" && descricao.trim() ? descricao.trim() : null, id],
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
      return result.rows[0];
    });
    if (!data) return res.status(404).json({ mensagem: "Local não encontrado." });
    return res.json({ data });
  } catch (error) {
    return responderErro(res, error, "atualizar");
  }
});

router.delete("/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensagem: "O id deve ser um inteiro positivo." });
  try {
    const desativado = await executarComHistorico(req, async (client, registrar) => {
      const local = await client.query("SELECT to_jsonb(l) AS snapshot FROM locais l WHERE id = $1 FOR UPDATE", [id]);
      if (!local.rowCount) return false;
      if (!local.rows[0].snapshot.ativo) return false;
      const [racks, switches, patchPanels, pontos, dispositivos] = await Promise.all([
        client.query("SELECT to_jsonb(r) AS snapshot FROM racks r WHERE local_id = $1", [id]),
        client.query("SELECT to_jsonb(s) AS snapshot FROM switches s JOIN racks r ON r.id = s.rack_id WHERE r.local_id = $1", [id]),
        client.query("SELECT to_jsonb(p) AS snapshot FROM patch_panels p JOIN racks r ON r.id = p.rack_id WHERE r.local_id = $1", [id]),
        client.query("SELECT to_jsonb(p) AS snapshot FROM pontos_rede p WHERE local_id = $1", [id]),
        client.query("SELECT to_jsonb(d) AS snapshot FROM dispositivos d WHERE local_id = $1", [id]),
      ]);
      await client.query("UPDATE locais SET ativo = false WHERE id = $1", [id]);
      const updated = await client.query(
        "SELECT to_jsonb(l) AS snapshot FROM locais l WHERE id = $1",
        [id],
      );
      const snapshotArray = (result: typeof racks) => result.rows.map((row) => row.snapshot);
      await registrar({
        entidade: "local",
        entidadeId: id,
        acao: "desativar",
        descricao: `Desativou o local ${local.rows[0].snapshot.nome} e os registros associados.`,
        antes: {
          local: local.rows[0].snapshot,
          racks: snapshotArray(racks),
          switches: snapshotArray(switches),
          patch_panels: snapshotArray(patchPanels),
          pontos_rede: snapshotArray(pontos),
          dispositivos: snapshotArray(dispositivos),
        },
        depois: updated.rows[0].snapshot,
      });
      return true;
    });
    if (!desativado) return res.status(404).json({ mensagem: "Local não encontrado ou já inativo." });
    return res.status(204).end();
  } catch (error) {
    return responderErro(res, error, "excluir");
  }
});

export default router;
