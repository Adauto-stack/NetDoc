import { Router } from "express";
import pool from "../db";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const [locais, racks, switches, patchPanels, pontos] = await Promise.all([
      pool.query("SELECT id::text, nome, bloco, descricao FROM locais ORDER BY bloco, nome"),
      pool.query(
        `SELECT id::text, nome, local_id::text AS "localId", tamanho_u AS "tamanhoU", temperatura
         FROM racks ORDER BY nome`,
      ),
      pool.query(
        `SELECT s.id::text, s.nome, s.modelo, s.rack_id::text AS "rackId",
          r.local_id::text AS "localId", host(s.ip) AS ip, s.uplink, s.status,
          s.portas_total AS "portasTotal"
         FROM switches s JOIN racks r ON r.id = s.rack_id ORDER BY s.nome`,
      ),
      pool.query(
        `SELECT p.id::text, p.nome, p.rack_id::text AS "rackId",
          r.local_id::text AS "localId", p.portas_total AS "portasTotal", p.categoria
         FROM patch_panels p JOIN racks r ON r.id = p.rack_id ORDER BY p.nome`,
      ),
      pool.query(
        `SELECT id::text, nome, local_id::text AS "localId", patch_panel_id::text AS "patchPanelId",
          porta_pp AS "portaPP", switch_id::text AS "switchId", porta_sw AS "portaSW", categoria, status
         FROM pontos_rede ORDER BY nome`,
      ),
    ]);
    return res.json({
      data: {
        locais: locais.rows,
        racks: racks.rows,
        switches: switches.rows,
        patchPanels: patchPanels.rows,
        pontos: pontos.rows,
      },
    });
  } catch (error) {
    console.error("Erro ao carregar dados da topologia:", error);
    return res.status(500).json({
      mensagem: "Não foi possível carregar os dados da topologia. Verifique as tabelas e a conexão com o banco.",
    });
  }
});

export default router;
