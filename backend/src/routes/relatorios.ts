import { Router } from "express";
import type { PoolClient } from "pg";
import pool from "../db";
import { exigirCargos } from "../auth";
import {
  gerarRelatorio,
  RELATORIOS,
  resumoRelatorios,
  validarTipoRelatorio,
} from "../relatorios";

const router = Router();

const camposVersao = `
  v.id::text, v.tipo, v.titulo, v.observacao,
  v.nome_arquivo AS "nomeArquivo", v.mime_type AS "mimeType",
  v.criado_em AS "criadoEm", v.expira_em AS "expiraEm",
  u.nome AS "geradoPor",
  EXISTS (SELECT 1 FROM relatorios_salvos s WHERE s.versao_id = v.id AND s.usuario_id = $1) AS salvo,
  EXISTS (SELECT 1 FROM relatorios_salvos s WHERE s.versao_id = v.id) AS "salvoPorAlguem",
  NOT EXISTS (SELECT 1 FROM relatorios_versoes mais_nova WHERE mais_nova.tipo = v.tipo AND mais_nova.id > v.id) AS atual
`;

function idVersaoValido(value: string) {
  return /^[1-9]\d*$/.test(value);
}

function parametro(value: string | string[] | undefined) {
  return typeof value === "string" ? value : null;
}

function caminhoArquivo(nome: string) {
  return `attachment; filename*=UTF-8''${encodeURIComponent(nome)}`;
}

async function rollback(client: PoolClient, contexto: string) {
  try {
    await client.query("ROLLBACK");
  } catch (error) {
    console.error(contexto, error);
  }
}

router.get("/", async (_req, res) => {
  try {
    const [resumo, versions] = await Promise.all([
      resumoRelatorios(),
      pool.query(
        `SELECT tipo, count(*)::int AS versoes,
          max(criado_em) AS "ultimaVersao"
         FROM relatorios_versoes
         WHERE expira_em IS NULL OR expira_em > now()
         GROUP BY tipo`,
      ),
    ]);
    const versionMap = new Map(versions.rows.map((row) => [row.tipo as string, row]));
    const documentos = Object.entries(RELATORIOS).map(([tipo, definition]) => ({
      tipo,
      titulo: definition.titulo,
      formato: definition.extensao.toUpperCase(),
      versoes: versionMap.get(tipo)?.versoes ?? 0,
      ultimaVersao: versionMap.get(tipo)?.ultimaVersao ?? null,
    }));
    return res.json({ data: { resumo, documentos } });
  } catch (error) {
    console.error("Erro ao consultar relatórios:", error);
    return res.status(500).json({ mensagem: "Não foi possível carregar os dados dos relatórios." });
  }
});

router.get("/salvos", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${camposVersao}
       FROM relatorios_salvos s
       JOIN relatorios_versoes v ON v.id = s.versao_id
       LEFT JOIN usuarios u ON u.id = v.gerado_por
       WHERE s.usuario_id = $1
       ORDER BY s.salvo_em DESC`,
      [req.usuario!.id],
    );
    return res.json({ data: result.rows });
  } catch (error) {
    console.error("Erro ao listar relatórios salvos:", error);
    return res.status(500).json({ mensagem: "Não foi possível carregar os relatórios salvos." });
  }
});

router.get("/:tipo/versoes", async (req, res) => {
  const tipo = parametro(req.params.tipo);
  if (!tipo || !validarTipoRelatorio(tipo)) return res.status(404).json({ mensagem: "Tipo de relatório não encontrado." });
  try {
    const result = await pool.query(
      `SELECT ${camposVersao}
       FROM relatorios_versoes v
       LEFT JOIN usuarios u ON u.id = v.gerado_por
       WHERE v.tipo = $2 AND (v.expira_em IS NULL OR v.expira_em > now())
       ORDER BY v.id DESC`,
      [req.usuario!.id, tipo],
    );
    return res.json({ data: result.rows });
  } catch (error) {
    console.error("Erro ao listar versões de relatório:", error);
    return res.status(500).json({ mensagem: "Não foi possível carregar as versões do relatório." });
  }
});

router.post("/:tipo/versoes", exigirCargos("administrador", "gerente"), async (req, res) => {
  const tipo = parametro(req.params.tipo);
  if (!tipo || !validarTipoRelatorio(tipo)) return res.status(404).json({ mensagem: "Tipo de relatório não encontrado." });
  let client: PoolClient | undefined;
  try {
    const arquivo = await gerarRelatorio(tipo, req.usuario!.nome);
    client = await pool.connect();
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`relatorio:${tipo}`]);
    await client.query(
      `UPDATE relatorios_versoes anterior
       SET expira_em = now() + interval '30 days'
       WHERE anterior.tipo = $1
         AND anterior.id = (
           SELECT max(atual.id) FROM relatorios_versoes atual WHERE atual.tipo = $1
         )
         AND NOT EXISTS (
           SELECT 1 FROM relatorios_salvos salvo WHERE salvo.versao_id = anterior.id
         )`,
      [tipo],
    );
    const version = await client.query(
      `INSERT INTO relatorios_versoes
        (tipo, titulo, nome_arquivo, mime_type, conteudo, gerado_por)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id::text, tipo, titulo, observacao, nome_arquivo AS "nomeArquivo",
         mime_type AS "mimeType", criado_em AS "criadoEm", expira_em AS "expiraEm"`,
      [tipo, RELATORIOS[tipo].titulo, arquivo.nomeArquivo, arquivo.mime, arquivo.conteudo, req.usuario!.id],
    );
    await client.query("COMMIT");
    return res.status(201).json({ data: version.rows[0] });
  } catch (error) {
    if (client) await rollback(client, "Erro ao desfazer a criação da versão do relatório:");
    console.error("Erro ao gerar versão do relatório:", error);
    return res.status(500).json({ mensagem: "Não foi possível gerar e salvar a versão do relatório." });
  } finally {
    client?.release();
  }
});

router.get("/:tipo/versoes/:id/arquivo", async (req, res) => {
  const tipo = parametro(req.params.tipo);
  const id = parametro(req.params.id);
  if (!tipo || !id || !validarTipoRelatorio(tipo) || !idVersaoValido(id)) {
    return res.status(400).json({ mensagem: "Versão de relatório inválida." });
  }
  try {
    const result = await pool.query(
      `SELECT nome_arquivo, mime_type, conteudo
       FROM relatorios_versoes
       WHERE id = $1 AND tipo = $2 AND (expira_em IS NULL OR expira_em > now())`,
      [id, tipo],
    );
    if (!result.rowCount) return res.status(404).json({ mensagem: "Esta versão expirou ou não existe." });
    const file = result.rows[0] as { nome_arquivo: string; mime_type: string; conteudo: Buffer };
    res.setHeader("Content-Type", file.mime_type);
    res.setHeader("Content-Disposition", caminhoArquivo(file.nome_arquivo));
    res.setHeader("Content-Length", file.conteudo.length);
    return res.send(file.conteudo);
  } catch (error) {
    console.error("Erro ao baixar versão do relatório:", error);
    return res.status(500).json({ mensagem: "Não foi possível baixar a versão do relatório." });
  }
});

router.patch("/:tipo/versoes/:id", exigirCargos("administrador", "gerente"), async (req, res) => {
  const tipo = parametro(req.params.tipo);
  const id = parametro(req.params.id);
  const { titulo, observacao } = req.body ?? {};
  if (!tipo || !id || !validarTipoRelatorio(tipo) || !idVersaoValido(id)) {
    return res.status(400).json({ mensagem: "Versão de relatório inválida." });
  }
  if (typeof titulo !== "string" || !titulo.trim() || titulo.trim().length > 160
    || (observacao !== null && observacao !== undefined && typeof observacao !== "string")
    || (typeof observacao === "string" && observacao.length > 2000)) {
    return res.status(400).json({ mensagem: "Informe um título válido e uma observação de até 2.000 caracteres." });
  }
  try {
    const result = await pool.query(
      `UPDATE relatorios_versoes
       SET titulo = $1, observacao = $2
       WHERE id = $3 AND tipo = $4 AND (expira_em IS NULL OR expira_em > now())
       RETURNING id::text, tipo, titulo, observacao, nome_arquivo AS "nomeArquivo",
         criado_em AS "criadoEm", expira_em AS "expiraEm"`,
      [titulo.trim(), typeof observacao === "string" && observacao.trim() ? observacao.trim() : null, id, tipo],
    );
    if (!result.rowCount) return res.status(404).json({ mensagem: "Esta versão expirou ou não existe." });
    return res.json({ data: result.rows[0] });
  } catch (error) {
    console.error("Erro ao atualizar metadados da versão:", error);
    return res.status(500).json({ mensagem: "Não foi possível atualizar a versão do relatório." });
  }
});

router.delete("/:tipo/versoes/:id", exigirCargos("administrador", "gerente"), async (req, res) => {
  const tipo = parametro(req.params.tipo);
  const id = parametro(req.params.id);
  if (!tipo || !id || !validarTipoRelatorio(tipo) || !idVersaoValido(id)) {
    return res.status(400).json({ mensagem: "Versão de relatório inválida." });
  }
  let client: PoolClient | undefined;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    const deleted = await client.query(
      "DELETE FROM relatorios_versoes WHERE id = $1 AND tipo = $2 RETURNING tipo",
      [id, tipo],
    );
    if (!deleted.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ mensagem: "Versão de relatório não encontrada." });
    }
    await client.query(
      `UPDATE relatorios_versoes
       SET expira_em = NULL
       WHERE id = (
         SELECT max(id) FROM relatorios_versoes WHERE tipo = $1
       )`,
      [tipo],
    );
    await client.query("COMMIT");
    return res.status(204).end();
  } catch (error) {
    if (client) await rollback(client, "Erro ao desfazer a exclusão da versão do relatório:");
    console.error("Erro ao excluir versão de relatório:", error);
    return res.status(500).json({ mensagem: "Não foi possível excluir a versão do relatório." });
  } finally {
    client?.release();
  }
});

router.post("/:tipo/versoes/:id/salvar", async (req, res) => {
  const tipo = parametro(req.params.tipo);
  const id = parametro(req.params.id);
  if (!tipo || !id || !validarTipoRelatorio(tipo) || !idVersaoValido(id)) {
    return res.status(400).json({ mensagem: "Versão de relatório inválida." });
  }
  let client: PoolClient | undefined;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    const version = await client.query(
      `SELECT id FROM relatorios_versoes
       WHERE id = $1 AND tipo = $2 AND (expira_em IS NULL OR expira_em > now())
       FOR UPDATE`,
      [id, tipo],
    );
    if (!version.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ mensagem: "Esta versão expirou ou não existe." });
    }
    await client.query(
      `INSERT INTO relatorios_salvos (versao_id, usuario_id)
       VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [id, req.usuario!.id],
    );
    await client.query("UPDATE relatorios_versoes SET expira_em = NULL WHERE id = $1", [id]);
    await client.query("COMMIT");
    return res.status(204).end();
  } catch (error) {
    if (client) await rollback(client, "Erro ao desfazer o salvamento da versão do relatório:");
    console.error("Erro ao salvar versão na biblioteca do usuário:", error);
    return res.status(500).json({ mensagem: "Não foi possível salvar a versão." });
  } finally {
    client?.release();
  }
});

router.delete("/:tipo/versoes/:id/salvar", async (req, res) => {
  const tipo = parametro(req.params.tipo);
  const id = parametro(req.params.id);
  if (!tipo || !id || !validarTipoRelatorio(tipo) || !idVersaoValido(id)) {
    return res.status(400).json({ mensagem: "Versão de relatório inválida." });
  }
  let client: PoolClient | undefined;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    const removed = await client.query(
      `DELETE FROM relatorios_salvos salvo
       USING relatorios_versoes versao
       WHERE salvo.versao_id = versao.id AND salvo.usuario_id = $1
         AND versao.id = $2 AND versao.tipo = $3
       RETURNING versao.id`,
      [req.usuario!.id, id, tipo],
    );
    if (removed.rowCount) {
      await client.query(
        `UPDATE relatorios_versoes versao
         SET expira_em = now() + interval '30 days'
         WHERE versao.id = $1
           AND NOT EXISTS (SELECT 1 FROM relatorios_salvos salvo WHERE salvo.versao_id = versao.id)
           AND EXISTS (SELECT 1 FROM relatorios_versoes mais_nova WHERE mais_nova.tipo = versao.tipo AND mais_nova.id > versao.id)`,
        [id],
      );
    }
    await client.query("COMMIT");
    return res.status(204).end();
  } catch (error) {
    if (client) await rollback(client, "Erro ao desfazer a remoção da versão dos salvos:");
    console.error("Erro ao remover versão dos salvos:", error);
    return res.status(500).json({ mensagem: "Não foi possível remover a versão dos salvos." });
  } finally {
    client?.release();
  }
});

export default router;
