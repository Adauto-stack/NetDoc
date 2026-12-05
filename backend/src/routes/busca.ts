import { Router } from "express";
import pool from "../db";
const router = Router();

interface ResultadoBusca {
  id: string;
  tipo: string;
  titulo: string;
  subtitulo: string;
  href: string;
}

const filtros: Record<string, string> = {
  usuario: "usuarios",
  usuarios: "usuarios",
  local: "locais",
  locais: "locais",
  rack: "racks",
  racks: "racks",
  switch: "switches",
  switches: "switches",
  patch: "patch-panels",
  "patch-panel": "patch-panels",
  "patch-panels": "patch-panels",
  ponto: "pontos",
  pontos: "pontos",
  certificacao: "certificacoes",
  certificacoes: "certificacoes",
  laudo: "certificacoes",
  laudos: "certificacoes",
};

router.get("/", async (req, res) => {
  const entrada = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const correspondencia = entrada.match(/^([a-z-]+):\s*(.*)$/i);
  const grupo = correspondencia?.[1] ? filtros[correspondencia[1].toLowerCase()] : undefined;
  const termo = (correspondencia?.[2] ?? entrada).trim();
  if (!termo) return res.json({ data: [] });
  if (termo.length > 100) return res.status(400).json({ mensagem: "A pesquisa deve ter no máximo 100 caracteres." });

  const buscaUsuarioPermitida = req.usuario?.cargo === "administrador" || req.usuario?.cargo === "gerente";
  if (grupo === "usuarios" && !buscaUsuarioPermitida) return res.json({ data: [] });

  const tarefas: Array<Promise<{ rows: ResultadoBusca[] }>> = [];
  const parametro = `%${termo}%`;
  if (!grupo || grupo === "locais") {
    tarefas.push(pool.query(
      `SELECT id::text, 'Local' AS tipo, nome AS titulo,
        'Bloco ' || bloco || COALESCE(' · ' || descricao, '') AS subtitulo, '/topologia' AS href
       FROM locais WHERE ativo = true
         AND (nome ILIKE $1 OR bloco ILIKE $1 OR COALESCE(descricao, '') ILIKE $1)
       ORDER BY nome LIMIT 8`,
      [parametro],
    ));
  }
  if (!grupo || grupo === "racks") {
    tarefas.push(pool.query(
      `SELECT r.id::text, 'Rack' AS tipo, r.nome AS titulo,
        'Local: ' || COALESCE(l.nome, 'Não Atribuído') || ' · ' || r.tamanho_u || 'U' AS subtitulo, '/racks' AS href
       FROM racks r LEFT JOIN locais l ON l.id = r.local_id AND l.ativo = true
       WHERE r.nome ILIKE $1 OR l.nome ILIKE $1
       ORDER BY r.nome LIMIT 8`,
      [parametro],
    ));
  }
  if (!grupo || grupo === "switches") {
    tarefas.push(pool.query(
      `SELECT s.id::text, 'Switch' AS tipo, s.nome AS titulo,
        s.modelo || ' · IP ' || host(s.ip) AS subtitulo, '/switches' AS href
       FROM switches s WHERE s.nome ILIKE $1 OR s.modelo ILIKE $1 OR host(s.ip) ILIKE $1
       ORDER BY s.nome LIMIT 8`,
      [parametro],
    ));
  }
  if (!grupo || grupo === "patch-panels") {
    tarefas.push(pool.query(
      `SELECT p.id::text, 'Patch panel' AS tipo, p.nome AS titulo,
        p.categoria || ' · ' || p.portas_total || ' portas' AS subtitulo, '/patch-panels' AS href
       FROM patch_panels p WHERE p.nome ILIKE $1 OR p.categoria ILIKE $1
       ORDER BY p.nome LIMIT 8`,
      [parametro],
    ));
  }
  if (!grupo || grupo === "pontos") {
    tarefas.push(pool.query(
      `SELECT id::text, 'Ponto de rede' AS tipo, nome AS titulo,
        categoria || ' · ' || status AS subtitulo, '/pontos-de-rede' AS href
       FROM pontos_rede WHERE nome ILIKE $1 OR categoria ILIKE $1 OR status ILIKE $1
       ORDER BY nome LIMIT 8`,
      [parametro],
    ));
  }
  if (!grupo || grupo === "certificacoes") {
    tarefas.push(pool.query(
      `SELECT t.id::text, 'Laudo' AS tipo, t.laudo AS titulo,
        p.nome || ' · ' || t.norma || ' · ' || t.resultado AS subtitulo,
        '/testes-de-certificacao' AS href
       FROM testes_certificacao t JOIN pontos_rede p ON p.id = t.ponto_id
       WHERE t.laudo ILIKE $1 OR t.tecnico ILIKE $1 OR t.norma ILIKE $1 OR t.resultado ILIKE $1 OR p.nome ILIKE $1
       ORDER BY t.data_teste DESC LIMIT 8`,
      [parametro],
    ));
  }
  if ((!grupo || grupo === "usuarios") && buscaUsuarioPermitida) {
    tarefas.push(pool.query(
      `SELECT id::text, 'Usuário' AS tipo, nome AS titulo,
        email || ' · ' || cargo AS subtitulo, '/usuarios' AS href
       FROM usuarios WHERE ativo = true AND (nome ILIKE $1 OR email ILIKE $1 OR cargo ILIKE $1)
       ORDER BY nome LIMIT 8`,
      [parametro],
    ));
  }

  try {
    const resultados = await Promise.all(tarefas);
    const data = resultados.flatMap((resultado) => resultado.rows).slice(0, 30);
    return res.json({ data });
  } catch (error) {
    console.error("Erro na pesquisa global:", error);
    return res.status(500).json({ mensagem: "Não foi possível concluir a pesquisa." });
  }
});

export default router;
