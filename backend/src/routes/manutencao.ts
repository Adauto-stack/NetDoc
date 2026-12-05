import { Router } from "express";
import type { PoolClient } from "pg";
import { exigirCargos } from "../auth";
import pool from "../db";

const router = Router();

const MOTIVOS = {
  rack: [
    { codigo: "TEMP", grupo: "TEMP", descricao: "Temperatura elevada" },
    { codigo: "VENT", grupo: "VENT", descricao: "Ventilação inadequada" },
    { codigo: "POEIRA", grupo: "POEIRA", descricao: "Acúmulo excessivo de poeira" },
    { codigo: "PORTA", grupo: "PORTA", descricao: "Porta danificada" },
    { codigo: "FECH", grupo: "FECH", descricao: "Fechadura danificada" },
    { codigo: "ESTR", grupo: "ESTR", descricao: "Estrutura física danificada" },
    { codigo: "FIX", grupo: "FIX", descricao: "Equipamento mal fixado" },
    { codigo: "OCUP", grupo: "OCUP", descricao: "Ocupação inadequada do espaço" },
    { codigo: "ATERR", grupo: "ATERR", descricao: "Problema no aterramento" },
    { codigo: "ORG", grupo: "ORG", descricao: "Organização inadequada dos cabos" },
  ],
  switch: [
    { codigo: "PORT_FUNC", grupo: "PORT", descricao: "Porta sem funcionamento" },
    { codigo: "PORT_INTERMITENTE", grupo: "PORT", descricao: "Porta com conexão intermitente" },
    { codigo: "PORT_VELOCIDADE", grupo: "PORT", descricao: "Porta com velocidade incompatível" },
    { codigo: "ENERG", grupo: "ENERG", descricao: "Falha na alimentação elétrica" },
    { codigo: "BOOT", grupo: "BOOT", descricao: "Falha na inicialização" },
    { codigo: "OVER", grupo: "OVER", descricao: "Superaquecimento" },
    { codigo: "VENT", grupo: "VENT", descricao: "Ventilação inadequada" },
    { codigo: "FAN", grupo: "FAN", descricao: "Ventoinha com defeito" },
    { codigo: "LED", grupo: "LED", descricao: "Indicadores luminosos com defeito" },
    { codigo: "FW", grupo: "FW", descricao: "Falha de firmware" },
    { codigo: "CONFIG", grupo: "CONFIG", descricao: "Configuração incorreta" },
    { codigo: "UPLINK", grupo: "UPLINK", descricao: "Falha na conexão de uplink" },
  ],
  patch_panel: [
    { codigo: "PORT_DAN", grupo: "PORT", descricao: "Porta danificada" },
    { codigo: "PORT_CONT", grupo: "PORT", descricao: "Porta sem continuidade" },
    { codigo: "PORT_INTERMITENTE", grupo: "PORT", descricao: "Conexão intermitente" },
    { codigo: "CON", grupo: "CON", descricao: "Conector mal terminado" },
    { codigo: "CAB", grupo: "CAB", descricao: "Cabo desconectado" },
    { codigo: "ID_INCORRETA", grupo: "ID", descricao: "Identificação incorreta" },
    { codigo: "ID_AUSENTE", grupo: "ID", descricao: "Ausência de identificação" },
    { codigo: "FIX", grupo: "FIX", descricao: "Fixação inadequada" },
    { codigo: "ESTR", grupo: "ESTR", descricao: "Estrutura danificada" },
  ],
  Roteador: [
    { codigo: "ENERG", grupo: "ENERG", descricao: "Falha na alimentação elétrica" },
    { codigo: "OVER", grupo: "OVER", descricao: "Superaquecimento" },
    { codigo: "PORT", grupo: "PORT", descricao: "Porta sem funcionamento" },
    { codigo: "UPLINK", grupo: "UPLINK", descricao: "Falha na conexão de uplink" },
    { codigo: "WAN", grupo: "WAN", descricao: "Falha na conexão WAN" },
    { codigo: "LAN", grupo: "LAN", descricao: "Falha na conexão LAN" },
    { codigo: "CONFIG", grupo: "CONFIG", descricao: "Configuração incorreta" },
    { codigo: "FW", grupo: "FW", descricao: "Falha de firmware" },
    { codigo: "REBOOT", grupo: "REBOOT", descricao: "Reinicializações inesperadas" },
  ],
  "Access Point": [
    { codigo: "ENERG", grupo: "ENERG", descricao: "Falha na alimentação elétrica" },
    { codigo: "POE", grupo: "POE", descricao: "Falha na alimentação PoE" },
    { codigo: "WIFI", grupo: "WIFI", descricao: "Rede Wi-Fi indisponível" },
    { codigo: "SINAL", grupo: "SINAL", descricao: "Sinal sem fio instável" },
    { codigo: "INT", grupo: "INT", descricao: "Desconexões frequentes" },
    { codigo: "OVER", grupo: "OVER", descricao: "Superaquecimento" },
    { codigo: "FW", grupo: "FW", descricao: "Falha de firmware" },
    { codigo: "CONFIG", grupo: "CONFIG", descricao: "Configuração incorreta" },
    { codigo: "FIX", grupo: "FIX", descricao: "Fixação inadequada" },
    { codigo: "CAB", grupo: "CAB", descricao: "Cabo de rede danificado" },
  ],
  Servidor: [
    { codigo: "ENERG", grupo: "ENERG", descricao: "Falha na alimentação elétrica" },
    { codigo: "OVER", grupo: "OVER", descricao: "Superaquecimento" },
    { codigo: "DISK", grupo: "DISK", descricao: "Falha no disco de armazenamento" },
    { codigo: "MEM", grupo: "MEM", descricao: "Falha de memória" },
    { codigo: "BOOT", grupo: "BOOT", descricao: "Falha na inicialização" },
    { codigo: "NET", grupo: "NET", descricao: "Falha na interface de rede" },
    { codigo: "FAN", grupo: "FAN", descricao: "Ventoinha com defeito" },
    { codigo: "RAID", grupo: "RAID", descricao: "Falha no conjunto RAID" },
    { codigo: "OS", grupo: "OS", descricao: "Falha no sistema operacional" },
    { codigo: "PSU", grupo: "PSU", descricao: "Falha na fonte de alimentação" },
  ],
  Computador: [
    { codigo: "ENERG", grupo: "ENERG", descricao: "Falha na alimentação elétrica" },
    { codigo: "BOOT", grupo: "BOOT", descricao: "Falha na inicialização" },
    { codigo: "DISK", grupo: "DISK", descricao: "Falha no armazenamento" },
    { codigo: "MEM", grupo: "MEM", descricao: "Falha de memória" },
    { codigo: "NET", grupo: "NET", descricao: "Interface de rede sem funcionamento" },
    { codigo: "PORT", grupo: "PORT", descricao: "Porta Ethernet danificada" },
    { codigo: "OVER", grupo: "OVER", descricao: "Superaquecimento" },
    { codigo: "FAN", grupo: "FAN", descricao: "Ventoinha com defeito" },
  ],
  Impressora: [
    { codigo: "ENERG", grupo: "ENERG", descricao: "Falha na alimentação elétrica" },
    { codigo: "NET", grupo: "NET", descricao: "Falha na conexão de rede" },
    { codigo: "PORT", grupo: "PORT", descricao: "Porta de rede danificada" },
    { codigo: "PAPEL", grupo: "PAPEL", descricao: "Falha no mecanismo de alimentação de papel" },
    { codigo: "ATOL", grupo: "ATOL", descricao: "Atolamento recorrente de papel" },
    { codigo: "FW", grupo: "FW", descricao: "Falha de firmware" },
    { codigo: "PRINT", grupo: "PRINT", descricao: "Falha no mecanismo de impressão" },
  ],
  ponto_rede: [
    { codigo: "ROMP", grupo: "ROMP", descricao: "Cabo rompido" },
    { codigo: "DAN", grupo: "DAN", descricao: "Cabo danificado" },
    { codigo: "EMEN", grupo: "EMEN", descricao: "Emenda inadequada" },
    { codigo: "ORG", grupo: "ORG", descricao: "Organização inadequada" },
    { codigo: "TRAC", grupo: "TRAC", descricao: "Trajeto inadequado" },
    { codigo: "INTER", grupo: "INTER", descricao: "Interferência identificada" },
    { codigo: "CATEG", grupo: "CATEG", descricao: "Categoria de cabo incompatível" },
  ],
} as const;

type TipoAlvo = "rack" | "switch" | "patch_panel" | "dispositivo" | "ponto_rede";
type Prioridade = "alta" | "media" | "baixa";
type Classificacao = "manutencao" | "risco" | "emergencia";

interface Alvo {
  id: string;
  nome: string;
  subtipo: string | null;
  localId: string | null;
  localNome: string;
  andar: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function tipoAlvoValido(value: unknown): value is TipoAlvo {
  return value === "rack" || value === "switch" || value === "patch_panel"
    || value === "dispositivo" || value === "ponto_rede";
}

function dataIsoValida(value: unknown) {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function nomePrefixo(value: string) {
  const prefixo = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  return prefixo || "ATIVO";
}

function prefixoCodigo(tipo: TipoAlvo, subtipo: string | null, grupo: string, nome: string) {
  if (grupo === "OUT") return `${nomePrefixo(nome)}-OUT`;
  if (tipo === "rack") return `RACK-${grupo}`;
  if (tipo === "switch") return `SW-${grupo}`;
  if (tipo === "patch_panel") return `PP-${grupo}`;
  if (tipo === "ponto_rede") return `CAB-${grupo}`;
  const prefixos: Record<string, string> = {
    Roteador: "RTR",
    "Access Point": "AP",
    Servidor: "SRV",
    Computador: "PC",
    Impressora: "IMP",
  };
  return `${prefixos[subtipo ?? ""] ?? nomePrefixo(nome)}-${grupo}`;
}

async function buscarAlvo(client: PoolClient, tipo: TipoAlvo, id: string): Promise<Alvo | null> {
  const consultas: Record<TipoAlvo, string> = {
    rack: `SELECT r.id::text, r.nome, NULL::text AS subtipo,
        CASE WHEN l.ativo THEN l.id::text END AS "localId",
        COALESCE(l.nome, 'Não Atribuído') AS "localNome", l.andar
      FROM racks r LEFT JOIN locais l ON l.id = r.local_id AND l.ativo = true
      WHERE r.id = $1 AND r.ativo = true`,
    switch: `SELECT s.id::text, s.nome, NULL::text AS subtipo,
        CASE WHEN l.ativo THEN l.id::text END AS "localId",
        COALESCE(l.nome, 'Não Atribuído') AS "localNome", l.andar
      FROM switches s JOIN racks r ON r.id = s.rack_id
      LEFT JOIN locais l ON l.id = r.local_id AND l.ativo = true
      WHERE s.id = $1 AND s.ativo = true AND r.ativo = true`,
    patch_panel: `SELECT p.id::text, p.nome, NULL::text AS subtipo,
        CASE WHEN l.ativo THEN l.id::text END AS "localId",
        COALESCE(l.nome, 'Não Atribuído') AS "localNome", l.andar
      FROM patch_panels p JOIN racks r ON r.id = p.rack_id
      LEFT JOIN locais l ON l.id = r.local_id AND l.ativo = true
      WHERE p.id = $1 AND p.ativo = true AND r.ativo = true`,
    dispositivo: `SELECT d.id::text, d.identificacao AS nome, d.tipo AS subtipo,
        CASE WHEN COALESCE(l.ativo, pl.ativo) THEN COALESCE(l.id, pl.id)::text END AS "localId",
        COALESCE(l.nome, pl.nome, 'Não Atribuído') AS "localNome",
        COALESCE(l.andar, pl.andar) AS andar
      FROM dispositivos d
      LEFT JOIN locais l ON l.id = d.local_id AND l.ativo = true
      LEFT JOIN pontos_rede p ON p.id = d.ponto_rede_id
      LEFT JOIN locais pl ON pl.id = p.local_id AND pl.ativo = true
      WHERE d.id = $1 AND d.ativo = true AND d.status <> 'Inativo'`,
    ponto_rede: `SELECT p.id::text, p.nome, NULL::text AS subtipo,
        CASE WHEN COALESCE(l.ativo, lr.ativo) THEN COALESCE(l.id, lr.id)::text END AS "localId",
        COALESCE(l.nome, lr.nome, 'Não Atribuído') AS "localNome",
        COALESCE(l.andar, lr.andar) AS andar
      FROM pontos_rede p
      LEFT JOIN locais l ON l.id = p.local_id AND l.ativo = true
      LEFT JOIN switches s ON s.id = p.switch_id
      LEFT JOIN racks r ON r.id = s.rack_id
      LEFT JOIN locais lr ON lr.id = r.local_id AND lr.ativo = true
      WHERE p.id = $1 AND p.ativo = true`,
  };
  const result = await client.query<Alvo>(consultas[tipo], [id]);
  return result.rows[0] ?? null;
}

async function buscarOcorrencias() {
  const result = await pool.query(
    `SELECT id::text, codigo, tipo_alvo AS "tipoAlvo", alvo_id AS "alvoId",
      alvo_nome AS "alvoNome", local_id::text AS "localId", local_nome AS "localNome",
      andar, motivo_codigo AS "motivoCodigo", motivo, outro_motivo AS "outroMotivo",
      descricao, prioridade, classificacao, status, origem,
      criado_por_nome AS "criadoPorNome", criado_por_cargo AS "criadoPorCargo",
      criado_em AS "criadoEm", responsavel_id::text AS "responsavelId",
      responsavel_nome AS "responsavelNome", inicio_em AS "inicioEm",
      resolvido_por_nome AS "resolvidoPorNome", solucao, resolvido_em AS "resolvidoEm"
     FROM public.manutencao_ocorrencias
     ORDER BY CASE status WHEN 'ocorrencia' THEN 0 WHEN 'em_andamento' THEN 1 ELSE 2 END,
      criado_em DESC, id DESC`,
  );
  return result.rows;
}

router.get("/catalogo", (_req, res) => {
  return res.json({ data: { motivos: MOTIVOS } });
});

router.get("/ativos", async (_req, res) => {
  try {
    const [racks, switches, panels, devices, points] = await Promise.all([
      pool.query(
        `SELECT 'rack' AS tipo, r.id::text AS id, r.nome,
          NULL::text AS subtipo, COALESCE(l.nome, 'Não Atribuído') AS local,
          l.andar, r.tamanho_u::text || 'U' AS detalhe
         FROM racks r LEFT JOIN locais l ON l.id = r.local_id AND l.ativo
         WHERE r.ativo ORDER BY r.nome`,
      ),
      pool.query(
        `SELECT 'switch' AS tipo, s.id::text AS id, s.nome,
          NULL::text AS subtipo, COALESCE(l.nome, 'Não Atribuído') AS local,
          l.andar, s.modelo AS detalhe
         FROM switches s JOIN racks r ON r.id = s.rack_id
         LEFT JOIN locais l ON l.id = r.local_id AND l.ativo
         WHERE s.ativo AND r.ativo ORDER BY s.nome`,
      ),
      pool.query(
        `SELECT 'patch_panel' AS tipo, p.id::text AS id, p.nome,
          NULL::text AS subtipo, COALESCE(l.nome, 'Não Atribuído') AS local,
          l.andar, p.categoria AS detalhe
         FROM patch_panels p JOIN racks r ON r.id = p.rack_id
         LEFT JOIN locais l ON l.id = r.local_id AND l.ativo
         WHERE p.ativo AND r.ativo ORDER BY p.nome`,
      ),
      pool.query(
        `SELECT 'dispositivo' AS tipo, d.id::text AS id, d.identificacao AS nome,
          d.tipo AS subtipo, COALESCE(l.nome, pl.nome, 'Não Atribuído') AS local,
          COALESCE(l.andar, pl.andar) AS andar, d.tipo AS detalhe
         FROM dispositivos d
         LEFT JOIN locais l ON l.id = d.local_id AND l.ativo
         LEFT JOIN pontos_rede p ON p.id = d.ponto_rede_id
         LEFT JOIN locais pl ON pl.id = p.local_id AND pl.ativo
         WHERE d.ativo AND d.status <> 'Inativo' ORDER BY d.identificacao`,
      ),
      pool.query(
        `SELECT 'ponto_rede' AS tipo, p.id::text AS id, p.nome,
          NULL::text AS subtipo, COALESCE(l.nome, lr.nome, 'Não Atribuído') AS local,
          COALESCE(l.andar, lr.andar) AS andar, p.categoria AS detalhe
         FROM pontos_rede p
         LEFT JOIN locais l ON l.id = p.local_id AND l.ativo
         LEFT JOIN switches s ON s.id = p.switch_id
         LEFT JOIN racks r ON r.id = s.rack_id
         LEFT JOIN locais lr ON lr.id = r.local_id AND lr.ativo
         WHERE p.ativo ORDER BY p.nome`,
      ),
    ]);
    return res.json({ data: [...racks.rows, ...switches.rows, ...panels.rows, ...devices.rows, ...points.rows] });
  } catch (error) {
    console.error("Erro ao listar ativos de manutenção:", error);
    return res.status(500).json({ mensagem: "Não foi possível carregar os equipamentos para manutenção." });
  }
});

router.get("/responsaveis", async (_req, res) => {
  try {
    const result = await pool.query(
      `      SELECT id::text, nome, cargo
       FROM public.usuarios
       WHERE ativo = true AND cargo IN ('administrador', 'gerente')
       ORDER BY nome`,
    );
    return res.json({ data: result.rows });
  } catch (error) {
    console.error("Erro ao listar técnicos responsáveis:", error);
    return res.status(500).json({ mensagem: "Não foi possível carregar os técnicos responsáveis." });
  }
});

router.get("/", async (_req, res) => {
  try {
    return res.json({ data: await buscarOcorrencias() });
  } catch (error) {
    console.error("Erro ao listar ocorrências de manutenção:", error);
    return res.status(500).json({ mensagem: "Não foi possível carregar as ocorrências de manutenção." });
  }
});

router.post("/", exigirCargos("administrador", "gerente"), async (req, res) => {
  const body: unknown = req.body;
  if (!isRecord(body) || !tipoAlvoValido(body.tipoAlvo)) {
    return res.status(400).json({ mensagem: "Selecione o tipo de equipamento." });
  }
  const tipo = body.tipoAlvo;
  const alvoId = typeof body.alvoId === "string" && /^[1-9]\d*$/.test(body.alvoId) ? body.alvoId : "";
  const motivoCodigo = typeof body.motivoCodigo === "string" ? body.motivoCodigo : "";
  const prioridade = body.prioridade;
  const classificacao = body.classificacao;
  const descricao = typeof body.descricao === "string" ? body.descricao.trim() : "";
  const outroMotivo = typeof body.outroMotivo === "string" ? body.outroMotivo.trim() : "";
  if (!alvoId || !["alta", "media", "baixa"].includes(String(prioridade))
    || !["manutencao", "risco", "emergencia"].includes(String(classificacao))
    || !descricao || descricao.length > 5000) {
    return res.status(400).json({ mensagem: "Preencha corretamente o equipamento, a descrição, a prioridade e a classificação." });
  }
  if (motivoCodigo === "OUTRO" && (!outroMotivo || outroMotivo.length > 250)) {
    return res.status(400).json({ mensagem: "Informe o motivo da falha selecionado como Outro motivo." });
  }
  try {
    const client = await pool.connect();
    let codigoCriado = "";
    let idInserido = "";
    try {
      await client.query("BEGIN");
      const alvo = await buscarAlvo(client, tipo, alvoId);
      if (!alvo) {
        await client.query("ROLLBACK");
        return res.status(404).json({ mensagem: "O equipamento não existe ou está inativo." });
      }
      const listaMotivos = tipo === "dispositivo"
        ? MOTIVOS[alvo.subtipo as keyof typeof MOTIVOS] ?? []
        : MOTIVOS[tipo];
      const motivo = listaMotivos.find((item) => item.codigo === motivoCodigo);
      if (motivoCodigo !== "OUTRO" && !motivo) {
        await client.query("ROLLBACK");
        return res.status(400).json({ mensagem: "Selecione um motivo válido para o tipo de equipamento." });
      }
      const grupo = motivo?.grupo ?? "OUT";
      const descricaoMotivo = motivo?.descricao ?? outroMotivo;
      const prefixo = prefixoCodigo(tipo, alvo.subtipo, grupo, alvo.nome);
      const codigo = await client.query<{ codigo: string }>(
        "SELECT public.proximo_codigo_manutencao($1) AS codigo",
        [prefixo],
      );
      const codigoGerado = codigo.rows[0]?.codigo;
      if (!codigoGerado) throw new Error("Não foi possível gerar o identificador da ocorrência.");
      const result = await client.query<{ id: string }>(
        `INSERT INTO public.manutencao_ocorrencias (
          codigo, tipo_alvo, alvo_id, alvo_nome, local_id, local_nome, andar,
          motivo_codigo, motivo, outro_motivo, descricao, prioridade, classificacao,
          criado_por, criado_por_nome, criado_por_cargo
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
        RETURNING id::text`,
        [
          codigoGerado, tipo, alvo.id, alvo.nome, alvo.localId,
          alvo.localNome, alvo.andar, motivoCodigo, descricaoMotivo,
          motivoCodigo === "OUTRO" ? outroMotivo : null, descricao,
          prioridade as Prioridade, classificacao as Classificacao,
          req.usuario!.id, req.usuario!.nome, req.usuario!.cargo,
        ],
      );
      const novoId = result.rows[0]?.id;
      if (!novoId) throw new Error("A ocorrência não retornou o identificador persistido.");
      codigoCriado = codigoGerado;
      idInserido = novoId;
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
    return res.status(201).json({ data: { id: idInserido, codigo: codigoCriado } });
  } catch (error) {
    console.error("Erro ao criar ocorrência de manutenção:", error);
    return res.status(500).json({ mensagem: "Não foi possível registrar a ocorrência." });
  }
});

router.patch("/:id/iniciar", exigirCargos("administrador", "gerente"), async (req, res) => {
  const id = typeof req.params.id === "string" && /^[1-9]\d*$/.test(req.params.id) ? req.params.id : null;
  const body: unknown = req.body;
  if (!id || !isRecord(body) || typeof body.responsavelId !== "string"
    || !/^[0-9a-f-]{36}$/i.test(body.responsavelId) || !dataIsoValida(body.inicioEm)) {
    return res.status(400).json({ mensagem: "Selecione um técnico e informe a data de início." });
  }
  const inicio = new Date(body.inicioEm as string);
  if (inicio.getTime() > Date.now()) {
    return res.status(400).json({ mensagem: "A data de início não pode estar no futuro." });
  }
  try {
    const result = await pool.query(
      `UPDATE public.manutencao_ocorrencias o
       SET status = 'em_andamento', responsavel_id = u.id,
           responsavel_nome = u.nome, inicio_em = $1
       FROM public.usuarios u
       WHERE o.id = $2 AND o.status = 'ocorrencia'
         AND date_trunc('minute', o.criado_em) <= date_trunc('minute', $1::timestamptz)
         AND u.id = $3 AND u.ativo = true AND u.cargo IN ('administrador', 'gerente')
       RETURNING o.id::text`,
      [inicio.toISOString(), id, body.responsavelId],
    );
    if (!result.rowCount) return res.status(409).json({ mensagem: "A ocorrência já mudou de estado ou o técnico selecionado não está ativo." });
    const atualizadoId = result.rows[0]?.id;
    if (!atualizadoId) throw new Error("O atendimento atualizado não retornou o identificador.");
    return res.json({ data: { id: atualizadoId } });
  } catch (error) {
    console.error("Erro ao iniciar atendimento da ocorrência:", error);
    return res.status(500).json({ mensagem: "Não foi possível iniciar o atendimento." });
  }
});

router.patch("/:id/resolver", exigirCargos("administrador", "gerente"), async (req, res) => {
  const id = typeof req.params.id === "string" && /^[1-9]\d*$/.test(req.params.id) ? req.params.id : null;
  const body: unknown = req.body;
  const solucao = isRecord(body) && typeof body.solucao === "string" ? body.solucao.trim() : "";
  if (!id || !isRecord(body) || !solucao || solucao.length > 5000 || !dataIsoValida(body.resolvidoEm)) {
    return res.status(400).json({ mensagem: "Informe como a falha foi resolvida e a data de resolução." });
  }
  const resolvidoEm = new Date(body.resolvidoEm as string);
  if (resolvidoEm.getTime() > Date.now()) {
    return res.status(400).json({ mensagem: "A data de resolução não pode estar no futuro." });
  }
  try {
    const result = await pool.query(
      `UPDATE public.manutencao_ocorrencias
       SET status = 'resolvido', solucao = $1, resolvido_em = $2,
           resolvido_por = $3, resolvido_por_nome = $4
       WHERE id = $5 AND status = 'em_andamento' AND inicio_em <= $2
       RETURNING id::text`,
      [solucao, resolvidoEm.toISOString(), req.usuario!.id, req.usuario!.nome, id],
    );
    if (!result.rowCount) return res.status(409).json({ mensagem: "A ocorrência precisa estar em andamento, e a resolução não pode anteceder o início." });
    const atualizadoId = result.rows[0]?.id;
    if (!atualizadoId) throw new Error("A ocorrência resolvida não retornou o identificador.");
    return res.json({ data: { id: atualizadoId } });
  } catch (error) {
    console.error("Erro ao resolver ocorrência de manutenção:", error);
    return res.status(500).json({ mensagem: "Não foi possível concluir a ocorrência." });
  }
});

export default router;
