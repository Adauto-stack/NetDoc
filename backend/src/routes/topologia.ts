import { Router } from "express";
import { exigirCargos } from "../auth";
import pool from "../db";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const [locais, racks, switches, patchPanels, pontos, dispositivos] = await Promise.all([
      pool.query("SELECT id::text, nome, bloco, descricao FROM locais ORDER BY bloco, nome"),
      pool.query(
        `SELECT id::text, nome, local_id::text AS "localId", tamanho_u AS "tamanhoU", temperatura
         FROM racks ORDER BY nome`,
      ),
      pool.query(
        `SELECT s.id::text, s.nome, s.modelo, s.rack_id::text AS "rackId",
          s.rack_posicao_u AS "rackPosicaoU", s.altura_u AS "alturaU",
          r.local_id::text AS "localId", host(s.ip) AS ip, s.uplink, s.status,
          s.portas_total AS "portasTotal"
         FROM switches s JOIN racks r ON r.id = s.rack_id ORDER BY s.nome`,
      ),
      pool.query(
        `SELECT p.id::text, p.nome, p.rack_id::text AS "rackId",
          p.rack_posicao_u AS "rackPosicaoU", p.altura_u AS "alturaU",
          r.local_id::text AS "localId", p.portas_total AS "portasTotal", p.categoria
         FROM patch_panels p JOIN racks r ON r.id = p.rack_id ORDER BY p.nome`,
      ),
      pool.query(
        `SELECT id::text, nome, local_id::text AS "localId", patch_panel_id::text AS "patchPanelId",
          porta_pp AS "portaPP", switch_id::text AS "switchId", porta_sw AS "portaSW", categoria, status
         FROM pontos_rede ORDER BY nome`,
      ),
      pool.query(
        `SELECT d.id::text, d.identificacao, d.categoria, d.tipo,
          d.local_id::text AS "localId", d.ponto_rede_id::text AS "pontoId",
          p.nome AS "pontoNome", s.nome AS "switchNome", p.porta_sw AS "portaSW", d.status
         FROM dispositivos d
         LEFT JOIN pontos_rede p ON p.id = d.ponto_rede_id
         LEFT JOIN switches s ON s.id = p.switch_id
         ORDER BY d.identificacao`,
      ),
    ]);
    return res.json({
      data: {
        locais: locais.rows,
        racks: racks.rows,
        switches: switches.rows,
        patchPanels: patchPanels.rows,
        pontos: pontos.rows,
        dispositivos: dispositivos.rows,
      },
    });
  } catch (error) {
    console.error("Erro ao carregar dados da topologia:", error);
    return res.status(500).json({
      mensagem: "Não foi possível carregar os dados da topologia. Verifique as tabelas e a conexão com o banco.",
    });
  }
});

router.get("/layout", async (_req, res) => {
  try {
    const result = await pool.query("SELECT posicoes FROM topologia_layout WHERE id = true");
    return res.json({ data: result.rows[0]?.posicoes ?? {} });
  } catch (error) {
    console.error("Erro ao carregar o layout da topologia:", error);
    return res.status(500).json({ mensagem: "Não foi possível carregar o layout da topologia." });
  }
});

router.put("/layout", exigirCargos("administrador", "gerente"), async (req, res) => {
  const posicoes = req.body?.posicoes;
  if (typeof posicoes !== "object" || posicoes === null || Array.isArray(posicoes)) {
    return res.status(400).json({ mensagem: "Envie um mapa de posições válido." });
  }
  const entradas = Object.entries(posicoes);
  if (entradas.length > 1000 || entradas.some(([id, ponto]) =>
    !/^(escola|local|rack|switch|patch-panel|ponto|dispositivo)(:[\w-]+)?$/.test(id) ||
    typeof ponto !== "object" || ponto === null ||
    !("x" in ponto) || !("y" in ponto) ||
    typeof ponto.x !== "number" || !Number.isFinite(ponto.x) ||
    typeof ponto.y !== "number" || !Number.isFinite(ponto.y) ||
    Math.abs(ponto.x) > 100000 || Math.abs(ponto.y) > 100000
  )) {
    return res.status(400).json({ mensagem: "Uma ou mais posições informadas são inválidas." });
  }
  try {
    const result = await pool.query(
      `INSERT INTO topologia_layout (id, posicoes, atualizado_por, atualizado_em)
       VALUES (true, $1::jsonb, $2, now())
       ON CONFLICT (id) DO UPDATE
         SET posicoes = EXCLUDED.posicoes,
             atualizado_por = EXCLUDED.atualizado_por,
             atualizado_em = EXCLUDED.atualizado_em
       RETURNING posicoes`,
      [JSON.stringify(posicoes), req.usuario?.id],
    );
    return res.json({ data: result.rows[0].posicoes });
  } catch (error) {
    console.error("Erro ao salvar o layout da topologia:", error);
    return res.status(500).json({ mensagem: "Não foi possível salvar o layout da topologia." });
  }
});

export default router;
