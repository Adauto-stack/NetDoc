import { Router, type Response } from "express";
import { exigirCargos } from "../auth";
import { executarComHistorico } from "../historico";
import pool from "../db";
import type { PoolClient } from "pg";

const router = Router();
const TIPOS = ["horizontal", "backbone", "patch_cord"] as const;
const CATEGORIAS = ["Cat5e", "Cat6", "Cat6A"] as const;
const TIPOS_FIBRA = ["OM1", "OM2", "OM3", "OM4", "OM5", "OS1", "OS2"] as const;
const STATUS = ["Ativo", "Inativo", "Defeito", "Reservado"] as const;
const TIPOS_EXTREMIDADE = ["patch_panel", "switch", "dispositivo", "ponto", "outro"] as const;

type TipoCabo = typeof TIPOS[number];
type TipoExtremidade = typeof TIPOS_EXTREMIDADE[number];

interface Extremidade {
  tipo: TipoExtremidade;
  id: string | null;
  porta: number | null;
  descricao: string | null;
  patchPanelId: string | null;
  switchId: string | null;
  dispositivoId: string | null;
  pontoId: string | null;
}

interface DadosCabo {
  codigo: string;
  tipo: TipoCabo;
  comprimentoM: number;
  status: typeof STATUS[number];
  localOrigemId: string | null;
  rackOrigemId: string | null;
  rackDestinoId: string | null;
  rackId: string | null;
  patchPanelId: string | null;
  portaPatchPanel: number | null;
  pontoRedeId: string | null;
  meio: "cobre" | "fibra_optica" | null;
  categoria: typeof CATEGORIAS[number] | null;
  tipoFibra: typeof TIPOS_FIBRA[number] | null;
  quantidadeFibras: number | null;
  terminacaoOrigem: string | null;
  terminacaoDestino: string | null;
  origem: Extremidade | null;
  destino: Extremidade | null;
}

function idValido(valor: string) {
  return /^[1-9]\d*$/.test(valor) ? valor : null;
}

function lerId(valor: unknown) {
  if (valor === undefined || valor === null || valor === "") return { valido: true, id: null };
  const id = idValido(String(valor));
  return { valido: id !== null, id };
}

function lerNumero(valor: unknown, inteiro = false) {
  if (valor === undefined || valor === null || valor === "") return { valido: true, numero: null };
  const numero = Number(valor);
  return {
    valido: Number.isFinite(numero) && (!inteiro || Number.isInteger(numero)),
    numero,
  };
}

function lerExtremidade(valor: unknown): Extremidade | null {
  if (typeof valor !== "object" || valor === null) return null;
  const dados = valor as Record<string, unknown>;
  const tipo = typeof dados.tipo === "string" && TIPOS_EXTREMIDADE.includes(dados.tipo as TipoExtremidade)
    ? dados.tipo as TipoExtremidade
    : null;
  const identificador = lerId(dados.id);
  const porta = lerNumero(dados.porta, true);
  const descricao = typeof dados.descricao === "string" ? dados.descricao.trim() : "";
  if (!tipo || !identificador.valido || !porta.valido) return null;
  if (tipo === "patch_panel" || tipo === "switch") {
    if (!identificador.id || !porta.numero || Number(porta.numero) < 1 || descricao) return null;
  } else if (tipo === "dispositivo" || tipo === "ponto") {
    if (!identificador.id || porta.numero !== null || descricao) return null;
  } else if (!descricao || descricao.length > 160 || identificador.id || porta.numero !== null) {
    return null;
  }
  return {
    tipo,
    id: identificador.id,
    porta: porta.numero,
    descricao: tipo === "outro" ? descricao : null,
    patchPanelId: tipo === "patch_panel" ? identificador.id : null,
    switchId: tipo === "switch" ? identificador.id : null,
    dispositivoId: tipo === "dispositivo" ? identificador.id : null,
    pontoId: tipo === "ponto" ? identificador.id : null,
  };
}

function validar(body: unknown): DadosCabo | null {
  if (typeof body !== "object" || body === null) return null;
  const dados = body as Record<string, unknown>;
  const tipo = typeof dados.tipo === "string" && TIPOS.includes(dados.tipo as TipoCabo)
    ? dados.tipo as TipoCabo
    : null;
  const codigo = typeof dados.codigo === "string" ? dados.codigo.trim() : "";
  const comprimento = lerNumero(dados.comprimentoM);
  const localOrigem = lerId(dados.localOrigemId);
  const rackOrigem = lerId(dados.rackOrigemId);
  const rackDestino = lerId(dados.rackDestinoId);
  const rack = lerId(dados.rackId);
  const patchPanel = lerId(dados.patchPanelId);
  const portaPatchPanel = lerNumero(dados.portaPatchPanel, true);
  const ponto = lerId(dados.pontoRedeId);
  const fibras = lerNumero(dados.quantidadeFibras, true);
  const categoria = typeof dados.categoria === "string" && CATEGORIAS.includes(dados.categoria as typeof CATEGORIAS[number])
    ? dados.categoria as typeof CATEGORIAS[number]
    : null;
  const tipoFibra = typeof dados.tipoFibra === "string" && TIPOS_FIBRA.includes(dados.tipoFibra as typeof TIPOS_FIBRA[number])
    ? dados.tipoFibra as typeof TIPOS_FIBRA[number]
    : null;
  const meio = dados.meio === "cobre" || dados.meio === "fibra_optica" ? dados.meio : null;
  const status = dados.status === undefined || dados.status === null || dados.status === ""
    ? "Ativo"
    : typeof dados.status === "string" && STATUS.includes(dados.status as typeof STATUS[number])
      ? dados.status as typeof STATUS[number]
      : null;
  const terminacaoOrigem = typeof dados.terminacaoOrigem === "string" ? dados.terminacaoOrigem.trim() : "";
  const terminacaoDestino = typeof dados.terminacaoDestino === "string" ? dados.terminacaoDestino.trim() : "";
  const origem = lerExtremidade(dados.origem);
  const destino = lerExtremidade(dados.destino);

  if (!tipo || !/^[A-Za-z0-9._-]{1,80}$/.test(codigo) ||
    !comprimento.valido || comprimento.numero === null || comprimento.numero <= 0 || comprimento.numero > 999999.99 ||
    !localOrigem.valido || !rackOrigem.valido || !rackDestino.valido || !rack.valido ||
    !patchPanel.valido || !portaPatchPanel.valido || !ponto.valido ||
    !fibras.valido || (fibras.numero !== null && fibras.numero < 1) || status === null) return null;

  const dadosBase: DadosCabo = {
    codigo,
    tipo,
    comprimentoM: comprimento.numero,
    status,
    localOrigemId: localOrigem.id,
    rackOrigemId: rackOrigem.id,
    rackDestinoId: rackDestino.id,
    rackId: rack.id,
    patchPanelId: patchPanel.id,
    portaPatchPanel: portaPatchPanel.numero,
    pontoRedeId: ponto.id,
    meio,
    categoria,
    tipoFibra,
    quantidadeFibras: fibras.numero,
    terminacaoOrigem: terminacaoOrigem || null,
    terminacaoDestino: terminacaoDestino || null,
    origem,
    destino,
  };

  if (tipo === "horizontal") {
    if (!localOrigem.id || !rackDestino.id || !patchPanel.id ||
      !portaPatchPanel.numero || portaPatchPanel.numero < 1 || !categoria ||
      meio !== null || tipoFibra !== null || fibras.numero !== null ||
      rackOrigem.id || rack.id || terminacaoOrigem || terminacaoDestino) return null;
  } else if (tipo === "backbone") {
    if (!rackOrigem.id || !rackDestino.id || rackOrigem.id === rackDestino.id ||
      !meio || rack.id || localOrigem.id || patchPanel.id || portaPatchPanel.numero !== null || ponto.id) return null;
    if (!terminacaoOrigem || !terminacaoDestino || terminacaoOrigem.length > 160 || terminacaoDestino.length > 160) return null;
    if (meio === "cobre" && (!categoria || tipoFibra || fibras.numero !== null)) return null;
    if (meio === "fibra_optica" && (categoria || !tipoFibra || !fibras.numero)) return null;
  } else {
    if (!meio || rackOrigem.id || rackDestino.id || localOrigem.id ||
      patchPanel.id || portaPatchPanel.numero !== null || ponto.id || terminacaoOrigem || terminacaoDestino ||
      !origem || !destino) return null;
    if (meio === "cobre" && (!categoria || tipoFibra || fibras.numero !== null)) return null;
    if (meio === "fibra_optica" && (categoria || !tipoFibra || fibras.numero !== null)) return null;
  }
  return dadosBase;
}

async function validarRelacoes(client: PoolClient, dados: DadosCabo, idAtual?: string) {
  if (dados.tipo === "horizontal") {
    const [local, rack, patch] = await Promise.all([
      client.query("SELECT ativo FROM public.locais WHERE id = $1", [dados.localOrigemId]),
      client.query("SELECT ativo FROM public.racks WHERE id = $1", [dados.rackDestinoId]),
      client.query("SELECT rack_id::text AS \"rackId\", ativo, portas_total AS \"portasTotal\" FROM public.patch_panels WHERE id = $1", [dados.patchPanelId]),
    ]);
    if (local.rows[0]?.ativo !== true) return "Selecione um local de origem ativo.";
    if (rack.rows[0]?.ativo !== true) return "Selecione um rack de destino ativo.";
    if (patch.rows[0]?.ativo !== true || patch.rows[0].rackId !== dados.rackDestinoId) {
      return "O Patch Panel deve estar ativo e instalado no rack de destino selecionado.";
    }
    if (dados.portaPatchPanel! > Number(patch.rows[0].portasTotal)) return "A porta selecionada excede a quantidade de portas do Patch Panel.";
    if (dados.pontoRedeId) {
      const ponto = await client.query(
        `SELECT local_id::text AS "localId", patch_panel_id::text AS "patchPanelId", porta_pp AS "portaPP", ativo
         FROM public.pontos_rede WHERE id = $1`,
        [dados.pontoRedeId],
      );
      const registro = ponto.rows[0];
      if (!registro?.ativo) return "O ponto de rede associado não existe ou está inativo.";
      if (registro.localId !== dados.localOrigemId) return "O ponto associado deve pertencer ao local de origem.";
      if (registro.patchPanelId && (registro.patchPanelId !== dados.patchPanelId || registro.portaPP !== dados.portaPatchPanel)) {
        return "O Patch Panel e a porta informados divergem da associação já registrada para este ponto.";
      }
    }
  } else if (dados.tipo === "backbone") {
    const racks = await client.query(
      "SELECT id::text, ativo FROM public.racks WHERE id = ANY($1::bigint[])",
      [[dados.rackOrigemId, dados.rackDestinoId]],
    );
    if (racks.rows.length !== 2 || racks.rows.some((rack) => rack.ativo !== true)) {
      return "Selecione racks de origem e destino ativos.";
    }
  } else {
    if (dados.rackId) {
      const rack = await client.query("SELECT ativo FROM public.racks WHERE id = $1", [dados.rackId]);
      if (rack.rows[0]?.ativo !== true) return "O rack relacionado deve estar ativo.";
    }
    for (const [label, extremidade] of [["origem", dados.origem], ["destino", dados.destino]] as const) {
      if (!extremidade) return "Informe as duas extremidades do Patch Cord.";
      if (extremidade.tipo === "patch_panel") {
        const result = await client.query(
          "SELECT portas_total AS total, ativo FROM public.patch_panels WHERE id = $1",
          [extremidade.id],
        );
        if (result.rows[0]?.ativo !== true) return `O Patch Panel de ${label} não existe ou está inativo.`;
        if (extremidade.porta! > Number(result.rows[0].total)) return `A porta de ${label} excede a quantidade de portas do Patch Panel.`;
      } else if (extremidade.tipo === "switch") {
        const result = await client.query(
          "SELECT portas_total AS total, ativo FROM public.switches WHERE id = $1",
          [extremidade.id],
        );
        if (result.rows[0]?.ativo !== true) return `O Switch de ${label} não existe ou está inativo.`;
        if (extremidade.porta! > Number(result.rows[0].total)) return `A porta de ${label} excede a quantidade de portas do Switch.`;
      } else if (extremidade.tipo === "dispositivo") {
        const result = await client.query("SELECT ativo FROM public.dispositivos WHERE id = $1", [extremidade.id]);
        if (result.rows[0]?.ativo !== true) return `O dispositivo de ${label} não existe ou está inativo.`;
      } else if (extremidade.tipo === "ponto") {
        const result = await client.query("SELECT ativo FROM public.pontos_rede WHERE id = $1", [extremidade.id]);
        if (result.rows[0]?.ativo !== true) return `O ponto de rede de ${label} não existe ou está inativo.`;
      }
    }
  }
  if (idAtual) {
    const atual = await client.query("SELECT id FROM public.cabos WHERE id = $1 FOR UPDATE", [idAtual]);
    if (!atual.rowCount) return "Cabeamento não encontrado.";
  }
  return null;
}

const COLUNAS = `c.id::text, c.codigo, c.tipo, c.comprimento_m AS "comprimentoM", c.status,
  c.local_origem_id::text AS "localOrigemId", lo.nome AS "localOrigemNome",
  c.rack_origem_id::text AS "rackOrigemId", ro.nome AS "rackOrigemNome",
  c.rack_destino_id::text AS "rackDestinoId", rd.nome AS "rackDestinoNome",
  c.rack_id::text AS "rackId", r.nome AS "rackNome",
  c.patch_panel_id::text AS "patchPanelId", pph.nome AS "patchPanelNome",
  c.porta_patch_panel AS "portaPatchPanel", c.ponto_rede_id::text AS "pontoRedeId", pr.nome AS "pontoRedeNome",
  c.meio, c.categoria, c.tipo_fibra AS "tipoFibra", c.quantidade_fibras AS "quantidadeFibras",
  c.terminacao_origem AS "terminacaoOrigem", c.terminacao_destino AS "terminacaoDestino",
  CASE WHEN c.tipo = 'patch_cord' THEN jsonb_build_object(
    'tipo', c.origem_tipo,
    'id', COALESCE(c.origem_patch_panel_id::text, c.origem_switch_id::text, c.origem_dispositivo_id::text, c.origem_ponto_id::text),
    'porta', c.origem_porta,
    'descricao', c.origem_descricao,
    'label', CASE c.origem_tipo
      WHEN 'patch_panel' THEN ppo.nome
      WHEN 'switch' THEN so.nome
      WHEN 'dispositivo' THEN do_.identificacao
      WHEN 'ponto' THEN po.nome
      ELSE c.origem_descricao END
  ) END AS origem,
  CASE WHEN c.tipo = 'patch_cord' THEN jsonb_build_object(
    'tipo', c.destino_tipo,
    'id', COALESCE(c.destino_patch_panel_id::text, c.destino_switch_id::text, c.destino_dispositivo_id::text, c.destino_ponto_id::text),
    'porta', c.destino_porta,
    'descricao', c.destino_descricao,
    'label', CASE c.destino_tipo
      WHEN 'patch_panel' THEN ppd.nome
      WHEN 'switch' THEN sd.nome
      WHEN 'dispositivo' THEN dd.identificacao
      WHEN 'ponto' THEN pd.nome
      ELSE c.destino_descricao END
  ) END AS destino`;

const JOINS = `FROM public.cabos c
  LEFT JOIN public.locais lo ON lo.id = c.local_origem_id
  LEFT JOIN public.racks ro ON ro.id = c.rack_origem_id
  LEFT JOIN public.racks rd ON rd.id = c.rack_destino_id
  LEFT JOIN public.racks r ON r.id = c.rack_id
  LEFT JOIN public.patch_panels pph ON pph.id = c.patch_panel_id
  LEFT JOIN public.pontos_rede pr ON pr.id = c.ponto_rede_id
  LEFT JOIN public.patch_panels ppo ON ppo.id = c.origem_patch_panel_id
  LEFT JOIN public.switches so ON so.id = c.origem_switch_id
  LEFT JOIN public.dispositivos do_ ON do_.id = c.origem_dispositivo_id
  LEFT JOIN public.pontos_rede po ON po.id = c.origem_ponto_id
  LEFT JOIN public.patch_panels ppd ON ppd.id = c.destino_patch_panel_id
  LEFT JOIN public.switches sd ON sd.id = c.destino_switch_id
  LEFT JOIN public.dispositivos dd ON dd.id = c.destino_dispositivo_id
  LEFT JOIN public.pontos_rede pd ON pd.id = c.destino_ponto_id`;

function valoresBanco(dados: DadosCabo) {
  const origem = dados.origem;
  const destino = dados.destino;
  return [
    dados.codigo, dados.tipo, dados.comprimentoM, dados.status,
    dados.localOrigemId, dados.rackOrigemId, dados.rackDestinoId, dados.rackId,
    dados.patchPanelId, dados.portaPatchPanel, dados.pontoRedeId,
    dados.meio, dados.categoria, dados.tipoFibra, dados.quantidadeFibras,
    dados.terminacaoOrigem, dados.terminacaoDestino,
    origem?.tipo ?? null, origem?.patchPanelId ?? null, origem?.switchId ?? null,
    origem?.dispositivoId ?? null, origem?.pontoId ?? null, origem?.descricao ?? null, origem?.porta ?? null,
    destino?.tipo ?? null, destino?.patchPanelId ?? null, destino?.switchId ?? null,
    destino?.dispositivoId ?? null, destino?.pontoId ?? null, destino?.descricao ?? null, destino?.porta ?? null,
  ];
}

const COLUNAS_BANCO = [
  "codigo", "tipo", "comprimento_m", "status",
  "local_origem_id", "rack_origem_id", "rack_destino_id", "rack_id",
  "patch_panel_id", "porta_patch_panel", "ponto_rede_id",
  "meio", "categoria", "tipo_fibra", "quantidade_fibras",
  "terminacao_origem", "terminacao_destino",
  "origem_tipo", "origem_patch_panel_id", "origem_switch_id", "origem_dispositivo_id",
  "origem_ponto_id", "origem_descricao", "origem_porta",
  "destino_tipo", "destino_patch_panel_id", "destino_switch_id", "destino_dispositivo_id",
  "destino_ponto_id", "destino_descricao", "destino_porta",
];

function responderErro(res: Response, error: unknown, operacao: string) {
  console.error(`Erro ao ${operacao} cabeamento:`, error);
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code: string }).code;
    const message = "message" in error && typeof error.message === "string" ? error.message : "";
    if (message.startsWith("CABEAMENTO:")) return res.status(409).json({ mensagem: message.slice("CABEAMENTO:".length).trim() });
    if (code === "23505") return res.status(409).json({ mensagem: "A identificação ou a porta já está em uso por outro cadastro." });
    if (code === "23503") return res.status(409).json({ mensagem: "Um dos registros relacionados não existe ou ainda possui cabeamentos associados." });
    if (code === "23514") return res.status(400).json({ mensagem: "Os dados não atendem às regras do tipo de cabeamento selecionado." });
  }
  return res.status(500).json({ mensagem: `Não foi possível ${operacao} o cabeamento.` });
}

router.get("/", async (_req, res) => {
  try {
    const result = await pool.query(`SELECT ${COLUNAS} ${JOINS} ORDER BY c.criado_em DESC, c.codigo`);
    return res.json({ data: result.rows });
  } catch (error) {
    return responderErro(res, error, "listar");
  }
});

router.post("/", exigirCargos("administrador", "gerente"), async (req, res) => {
  const dados = validar(req.body);
  if (!dados) return res.status(400).json({ mensagem: "Preencha os campos obrigatórios do tipo de cabeamento selecionado." });
  try {
    const data = await executarComHistorico(req, async (client, registrar) => {
      const erroRelacao = await validarRelacoes(client, dados);
      if (erroRelacao) throw Object.assign(new Error(erroRelacao), { code: "CABO_RELACAO" });
      const colunas = COLUNAS_BANCO.map((coluna) => `"${coluna}"`).join(", ");
      const parametros = COLUNAS_BANCO.map((_, index) => `$${index + 1}`).join(", ");
      const inserted = await client.query(
        `INSERT INTO public.cabos (${colunas}) VALUES (${parametros}) RETURNING id`,
        valoresBanco(dados),
      );
      const id = String(inserted.rows[0].id);
      const snapshot = await client.query("SELECT to_jsonb(c) AS snapshot FROM public.cabos c WHERE id = $1", [id]);
      await registrar({
        entidade: "cabeamento", entidadeId: id, acao: "criar",
        descricao: `Cadastrou o cabeamento ${dados.codigo}.`,
        antes: null, depois: snapshot.rows[0].snapshot,
      });
      return (await client.query(`SELECT ${COLUNAS} ${JOINS} WHERE c.id = $1`, [id])).rows[0];
    });
    return res.status(201).json({ data });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "CABO_RELACAO") {
      return res.status(400).json({ mensagem: error instanceof Error ? error.message : "Relação de cabeamento inválida." });
    }
    return responderErro(res, error, "cadastrar");
  }
});

router.put("/:id", exigirCargos("administrador", "gerente"), async (req, res) => {
  const id = typeof req.params.id === "string" ? idValido(req.params.id) : null;
  if (!id) return res.status(400).json({ mensagem: "Identificador do cabeamento inválido." });
  const dados = validar(req.body);
  if (!dados) return res.status(400).json({ mensagem: "Preencha os campos obrigatórios do tipo de cabeamento selecionado." });
  try {
    const data = await executarComHistorico(req, async (client, registrar) => {
      const anterior = await client.query("SELECT to_jsonb(c) AS snapshot FROM public.cabos c WHERE id = $1 FOR UPDATE", [id]);
      if (!anterior.rowCount) return null;
      const erroRelacao = await validarRelacoes(client, dados, id);
      if (erroRelacao) throw Object.assign(new Error(erroRelacao), { code: "CABO_RELACAO" });
      const sets = COLUNAS_BANCO.map((coluna, index) => `"${coluna}" = $${index + 1}`).join(", ");
      await client.query(
        `UPDATE public.cabos SET ${sets}, atualizado_em = now() WHERE id = $${COLUNAS_BANCO.length + 1}`,
        [...valoresBanco(dados), id],
      );
      const atual = await client.query("SELECT to_jsonb(c) AS snapshot FROM public.cabos c WHERE id = $1", [id]);
      await registrar({
        entidade: "cabeamento", entidadeId: id, acao: "editar",
        descricao: `Editou o cabeamento ${dados.codigo}.`,
        antes: anterior.rows[0].snapshot, depois: atual.rows[0].snapshot,
      });
      return (await client.query(`SELECT ${COLUNAS} ${JOINS} WHERE c.id = $1`, [id])).rows[0];
    });
    if (!data) return res.status(404).json({ mensagem: "Cabeamento não encontrado." });
    return res.json({ data });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "CABO_RELACAO") {
      return res.status(400).json({ mensagem: error instanceof Error ? error.message : "Relação de cabeamento inválida." });
    }
    return responderErro(res, error, "atualizar");
  }
});

router.delete("/:id", exigirCargos("administrador", "gerente"), async (req, res) => {
  const id = typeof req.params.id === "string" ? idValido(req.params.id) : null;
  if (!id) return res.status(400).json({ mensagem: "Identificador do cabeamento inválido." });
  try {
    const result = await executarComHistorico(req, async (client, registrar) => {
      const snapshot = await client.query("SELECT to_jsonb(c) AS snapshot FROM public.cabos c WHERE id = $1 FOR UPDATE", [id]);
      if (!snapshot.rowCount) return false;
      await client.query("DELETE FROM public.cabos WHERE id = $1", [id]);
      await registrar({
        entidade: "cabeamento", entidadeId: id, acao: "excluir",
        descricao: `Excluiu o cabeamento ${snapshot.rows[0].snapshot.codigo}.`,
        antes: snapshot.rows[0].snapshot, depois: null,
      });
      return true;
    });
    if (!result) return res.status(404).json({ mensagem: "Cabeamento não encontrado." });
    return res.status(204).end();
  } catch (error) {
    return responderErro(res, error, "excluir");
  }
});

export default router;
