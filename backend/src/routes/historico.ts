import { Router } from "express";
import { exigirCargos } from "../auth";
import pool from "../db";
import type { PoolClient } from "pg";

const router = Router();

interface DefinicaoEntidade {
  tabela: string;
  chave: string;
  colunas: string[];
}

const entidades: Record<string, DefinicaoEntidade> = {
  local: { tabela: "locais", chave: "id", colunas: ["id", "nome", "andar", "descricao", "criado_em", "ativo"] },
  rack: { tabela: "racks", chave: "id", colunas: ["id", "nome", "local_id", "tamanho_u", "temperatura", "criado_em", "ativo"] },
  switch: { tabela: "switches", chave: "id", colunas: ["id", "nome", "modelo", "rack_id", "ip", "uplink", "portas_total", "rack_posicao_u", "altura_u", "status", "criado_em", "ativo"] },
  patch_panel: { tabela: "patch_panels", chave: "id", colunas: ["id", "nome", "rack_id", "portas_total", "rack_posicao_u", "altura_u", "categoria", "criado_em", "ativo"] },
  ponto_rede: { tabela: "pontos_rede", chave: "id", colunas: ["id", "nome", "local_id", "patch_panel_id", "porta_pp", "switch_id", "porta_sw", "categoria", "status", "criado_em", "ativo"] },
  dispositivo: { tabela: "dispositivos", chave: "id", colunas: ["id", "identificacao", "categoria", "tipo", "local_id", "rack_id", "rack_posicao_u", "altura_u", "ponto_rede_id", "status", "criado_em", "atualizado_em", "ativo"] },
  teste: { tabela: "testes_certificacao", chave: "id", colunas: ["id", "laudo", "ponto_id", "norma", "next_db", "atenuacao_db", "data_teste", "tecnico", "resultado", "criado_em"] },
  topologia: { tabela: "topologia_layout", chave: "id", colunas: ["id", "posicoes", "atualizado_por", "atualizado_em"] },
  etiqueta_modelo: { tabela: "etiqueta_modelos", chave: "id", colunas: ["id", "nome", "largura_mm", "altura_mm", "criado_por", "criado_em", "atualizado_por", "atualizado_em"] },
  cabeamento: {
    tabela: "cabos",
    chave: "id",
    colunas: [
      "id", "codigo", "tipo", "comprimento_m", "status", "local_origem_id", "rack_origem_id",
      "rack_destino_id", "rack_id", "patch_panel_id", "porta_patch_panel", "ponto_rede_id",
      "meio", "categoria", "tipo_fibra", "quantidade_fibras", "terminacao_origem", "terminacao_destino",
      "origem_tipo", "origem_patch_panel_id", "origem_switch_id", "origem_dispositivo_id",
      "origem_ponto_id", "origem_descricao", "origem_porta", "destino_tipo", "destino_patch_panel_id",
      "destino_switch_id", "destino_dispositivo_id", "destino_ponto_id", "destino_descricao",
      "destino_porta", "criado_em", "atualizado_em",
    ],
  },
};

function identificadorSql(valor: string) {
  return `"${valor.replaceAll('"', '""')}"`;
}

function completarSnapshot(entidade: DefinicaoEntidade, snapshot: Record<string, unknown>) {
  if (entidade.tabela !== "dispositivos") return snapshot;
  const completo = { ...snapshot };
  if (!Object.hasOwn(completo, "rack_id")) completo.rack_id = null;
  if (!Object.hasOwn(completo, "rack_posicao_u")) completo.rack_posicao_u = null;
  if (!Object.hasOwn(completo, "altura_u")) completo.altura_u = 1;
  return completo;
}

function jsonEstavel(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(jsonEstavel);
  if (typeof valor === "object" && valor !== null) {
    return Object.fromEntries(
      Object.entries(valor).sort(([a], [b]) => a.localeCompare(b)).map(([chave, item]) => [chave, jsonEstavel(item)]),
    );
  }
  return valor;
}

function snapshotsIguais(
  atual: Record<string, unknown>,
  esperado: Record<string, unknown>,
  entidade: DefinicaoEntidade,
) {
  return JSON.stringify(jsonEstavel(atual)) === JSON.stringify(jsonEstavel(completarSnapshot(entidade, esperado)));
}

async function inserirSnapshot(
  client: PoolClient,
  entidade: DefinicaoEntidade,
  snapshot: Record<string, unknown>,
) {
  snapshot = completarSnapshot(entidade, snapshot);
  const colunas = entidade.colunas.filter((coluna) => Object.hasOwn(snapshot, coluna));
  if (colunas.length !== entidade.colunas.length) throw new Error("O snapshot está incompleto para restaurar o registro.");
  const nomes = colunas.map(identificadorSql).join(", ");
  const campos = colunas.map((coluna) => `(jsonb_populate_record(NULL::public.${entidade.tabela}, $1::jsonb)).${identificadorSql(coluna)}`).join(", ");
  await client.query(
    `INSERT INTO public.${entidade.tabela} (${nomes}) OVERRIDING SYSTEM VALUE SELECT ${campos}`,
    [JSON.stringify(snapshot)],
  );
}

async function verificarSnapshots(
  client: PoolClient,
  entidade: DefinicaoEntidade,
  snapshots: unknown,
) {
  if (!Array.isArray(snapshots)) return false;
  for (const snapshot of snapshots) {
    if (typeof snapshot !== "object" || snapshot === null || !("id" in snapshot)) return false;
    const snapshotCompleto = completarSnapshot(entidade, snapshot as Record<string, unknown>);
    const result = await client.query(
      `SELECT to_jsonb(t) = $2::jsonb AS igual
       FROM public.${entidade.tabela} t
       WHERE t.${identificadorSql(entidade.chave)} = $1
       FOR UPDATE`,
      [snapshot.id, JSON.stringify(snapshotCompleto)],
    );
    if (!result.rows[0]?.igual) return false;
  }
  return true;
}

router.get("/", exigirCargos("administrador", "gerente"), async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT h.id::text, h.entidade, h.entidade_id AS "entidadeId",
        h.acao, h.descricao, h.usuario_nome AS "usuarioNome",
        h.usuario_cargo AS "usuarioCargo", h.criado_em AS "criadoEm",
        h.expira_em AS "expiraEm", h.desfeito_em AS "desfeitoEm",
        (h.desfeito_em IS NULL AND NOT EXISTS (
          SELECT 1 FROM public.historico_acoes mais_novo
          WHERE mais_novo.entidade = h.entidade
            AND mais_novo.entidade_id = h.entidade_id
            AND mais_novo.desfeito_em IS NULL
            AND (mais_novo.criado_em, mais_novo.id) > (h.criado_em, h.id)
        )) AS "podeDesfazer"
       FROM public.historico_acoes h
       WHERE h.expira_em > now()
       ORDER BY h.criado_em DESC, h.id DESC
       LIMIT 500`,
    );
    return res.json({ data: result.rows });
  } catch (error) {
    console.error("Erro ao consultar histórico:", error);
    return res.status(500).json({ mensagem: "Não foi possível carregar o histórico de ações." });
  }
});

router.post("/:id/desfazer", exigirCargos("administrador", "gerente"), async (req, res) => {
  const id = typeof req.params.id === "string" && /^[1-9]\d*$/.test(req.params.id) ? req.params.id : null;
  if (!id) return res.status(400).json({ mensagem: "Identificador do histórico inválido." });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const historyResult = await client.query(
      `SELECT * FROM public.historico_acoes WHERE id = $1 FOR UPDATE`,
      [id],
    );
    const history = historyResult.rows[0];
    if (!history) {
      await client.query("ROLLBACK");
      return res.status(404).json({ mensagem: "Ação não encontrada no histórico." });
    }
    if (history.desfeito_em) {
      await client.query("ROLLBACK");
      return res.status(409).json({ mensagem: "Esta ação já foi desfeita." });
    }
    if (new Date(history.expira_em as string | Date).getTime() <= Date.now()) {
      await client.query("ROLLBACK");
      return res.status(410).json({ mensagem: "O prazo de 14 dias para desfazer esta ação expirou." });
    }
    const newer = await client.query(
      `SELECT 1 FROM public.historico_acoes
       WHERE entidade = $1 AND entidade_id = $2 AND desfeito_em IS NULL
         AND (criado_em, id) > ($3, $4)
       LIMIT 1`,
      [history.entidade, history.entidade_id, history.criado_em, history.id],
    );
    if (newer.rowCount) {
      await client.query("ROLLBACK");
      return res.status(409).json({ mensagem: "Desfaça primeiro a ação mais recente deste registro." });
    }

    const entity = entidades[history.entidade as string];
    if (!entity) {
      await client.query("ROLLBACK");
      return res.status(400).json({ mensagem: "Esta ação não pode ser desfeita." });
    }
    const key = history.entidade_id as string;
    const keyColumn = identificadorSql(entity.chave);
    const currentResult = await client.query(
      `SELECT to_jsonb(t) AS registro FROM public.${entity.tabela} t WHERE t.${keyColumn} = $1 FOR UPDATE`,
      [entity.chave === "id" && history.entidade !== "topologia" ? key : history.entidade === "topologia" ? true : key],
    );
    const current = currentResult.rows[0]?.registro as Record<string, unknown> | undefined;

    if (history.acao === "desativar" && history.entidade === "local") {
      const after = history.depois as Record<string, unknown> | null;
      const before = history.antes as Record<string, unknown> | null;
      if (!current || !after || !before || !snapshotsIguais(current, after, entity)) {
        await client.query("ROLLBACK");
        return res.status(409).json({ mensagem: "O local foi alterado depois desta ação; não é seguro desfazê-la." });
      }
      const originalLocal = before.local as Record<string, unknown>;
      await client.query(
        `UPDATE public.locais SET nome = $1, andar = $2, descricao = $3, criado_em = $4, ativo = $5 WHERE id = $6`,
        [originalLocal.nome, originalLocal.andar, originalLocal.descricao, originalLocal.criado_em, true, key],
      );
      for (const [table, records] of Object.entries({
        racks: before.racks,
        switches: before.switches,
        patch_panels: before.patch_panels,
        pontos_rede: before.pontos_rede,
        dispositivos: before.dispositivos,
      })) {
        if (!Array.isArray(records)) continue;
        for (const item of records) {
          const record = item as Record<string, unknown>;
          await client.query(`UPDATE public.${table} SET ativo = $1 WHERE id = $2`, [record.ativo, record.id]);
        }
      }
    } else if (history.acao === "excluir" && history.entidade === "local") {
      const before = history.antes as Record<string, unknown> | null;
      const after = history.depois as Record<string, unknown> | null;
      const originalLocal = before?.local;
      if (current || !before || !after || !originalLocal || after.local !== null) {
        await client.query("ROLLBACK");
        return res.status(409).json({ mensagem: "O local já existe ou os snapshots da exclusão estão incompletos." });
      }

      const colecoes: Array<["rack" | "switch" | "patch_panel" | "ponto_rede" | "dispositivo", string]> = [
        ["rack", "racks"],
        ["switch", "switches"],
        ["patch_panel", "patch_panels"],
        ["ponto_rede", "pontos_rede"],
        ["dispositivo", "dispositivos"],
      ];
      for (const [tipo, chave] of colecoes) {
        const definicao = entidades[tipo];
        if (!definicao || !(await verificarSnapshots(client, definicao, after[chave]))) {
          await client.query("ROLLBACK");
          return res.status(409).json({
            mensagem: "Um ou mais componentes foram alterados desde a exclusão; não é seguro restaurar o local.",
          });
        }
      }

      const localEntity = entidades.local;
      if (!localEntity) throw new Error("A definição do local está ausente no histórico.");
      await inserirSnapshot(client, localEntity, originalLocal as Record<string, unknown>);
      const restaurarVinculos = async (
        tabela: string,
        snapshots: unknown,
        colunas: string[],
      ) => {
        if (!Array.isArray(snapshots)) return;
        for (const item of snapshots) {
          if (typeof item !== "object" || item === null) continue;
          const record = item as Record<string, unknown>;
          const assignments = colunas.map((column, index) =>
            `${identificadorSql(column)} = $${index + 1}`,
          ).join(", ");
          await client.query(
            `UPDATE public.${tabela} SET ${assignments} WHERE id = $${colunas.length + 1}`,
            [...colunas.map((column) => record[column]), record.id],
          );
        }
      };
      await restaurarVinculos("racks", before.racks, ["local_id"]);
      await restaurarVinculos("racks", before.racks, ["ativo"]);
      await restaurarVinculos("switches", before.switches, ["ativo"]);
      await restaurarVinculos("patch_panels", before.patch_panels, ["ativo"]);
      await restaurarVinculos("pontos_rede", before.pontos_rede, ["local_id"]);
      await restaurarVinculos("pontos_rede", before.pontos_rede, ["ativo"]);
      await restaurarVinculos("dispositivos", before.dispositivos, ["local_id"]);
      await restaurarVinculos("dispositivos", before.dispositivos, ["ativo"]);
    } else if (history.acao === "criar" || history.acao === "layout" && history.antes === null) {
      const after = history.depois as Record<string, unknown> | null;
      if (!current || !after || !snapshotsIguais(current, after, entity)) {
        await client.query("ROLLBACK");
        return res.status(409).json({ mensagem: "O registro foi alterado depois desta ação; não é seguro removê-lo." });
      }
      await client.query(
        `DELETE FROM public.${entity.tabela} t WHERE t.${keyColumn} = $1`,
        [entity.chave === "id" && history.entidade !== "topologia" ? key : history.entidade === "topologia" ? true : key],
      );
    } else if (history.acao === "editar" || history.acao === "layout") {
      const before = history.antes as Record<string, unknown> | null;
      const after = history.depois as Record<string, unknown> | null;
      if (!current || !before || !after || !snapshotsIguais(current, after, entity)) {
        await client.query("ROLLBACK");
        return res.status(409).json({ mensagem: "O registro foi alterado depois desta ação; não é seguro restaurar a versão anterior." });
      }
      const cols = entity.colunas.filter((column) =>
        column !== (history.entidade === "teste" ? "id" : entity.chave),
      );
      const sets = cols.map((column) => `${identificadorSql(column)} = (jsonb_populate_record(NULL::public.${entity.tabela}, $1::jsonb)).${identificadorSql(column)}`).join(", ");
      await client.query(
        `UPDATE public.${entity.tabela} t SET ${sets}
         WHERE t.${keyColumn} = $2 AND to_jsonb(t) = $3::jsonb`,
        [JSON.stringify(completarSnapshot(entity, before)), entity.chave === "id" && history.entidade !== "topologia" ? key : history.entidade === "topologia" ? true : key, JSON.stringify(completarSnapshot(entity, after))],
      );
    } else if (history.acao === "excluir") {
      if (current) {
        await client.query("ROLLBACK");
        return res.status(409).json({ mensagem: "Já existe um registro com o mesmo identificador; não é possível restaurar." });
      }
      const before = history.antes as Record<string, unknown> | null;
      if (!before) {
        await client.query("ROLLBACK");
        return res.status(400).json({ mensagem: "O snapshot da ação não está disponível." });
      }
      await inserirSnapshot(client, entity, before);
    } else {
      await client.query("ROLLBACK");
      return res.status(400).json({ mensagem: "Esta ação não pode ser desfeita." });
    }

    await client.query(
      `UPDATE public.historico_acoes SET desfeito_em = now(), desfeito_por = $1 WHERE id = $2`,
      [req.usuario?.id, id],
    );
    await client.query("COMMIT");
    return res.json({ data: { id, desfeito: true } });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Erro ao desfazer ação do histórico:", error);
    const code = typeof error === "object" && error !== null && "code" in error
      ? (error as { code: string }).code
      : "";
    if (code === "23503" || code === "23505" || code === "23514") {
      return res.status(409).json({ mensagem: "A integridade dos registros impede desfazer esta ação. Resolva os vínculos relacionados primeiro." });
    }
    return res.status(500).json({ mensagem: "Não foi possível desfazer esta ação." });
  } finally {
    client.release();
  }
});

export default router;
