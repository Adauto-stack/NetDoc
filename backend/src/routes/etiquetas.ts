import { Router } from "express";
import { exigirCargos } from "../auth";
import { executarComHistorico } from "../historico";
import pool from "../db";

const router = Router();

const LARGURA_MINIMA_MM = 75;
const LARGURA_MAXIMA_MM = 194;
const ALTURA_MINIMA_MM = 30;
const ALTURA_MAXIMA_MM = 281;

interface EtiquetaModeloLinha {
  id: string;
  nome: string;
  larguraMm: number;
  alturaMm: number;
  criadoEm: string;
  atualizadoEm: string;
}

function dimensoesValidas(larguraMm: unknown, alturaMm: unknown) {
  return Number.isInteger(larguraMm)
    && Number.isInteger(alturaMm)
    && Number(larguraMm) >= LARGURA_MINIMA_MM
    && Number(larguraMm) <= LARGURA_MAXIMA_MM
    && Number(alturaMm) >= ALTURA_MINIMA_MM
    && Number(alturaMm) <= ALTURA_MAXIMA_MM;
}

function nomeValido(nome: unknown): nome is string {
  return typeof nome === "string" && nome.trim().length >= 2 && nome.trim().length <= 80;
}

function idValido(valor: unknown): valor is string {
  return typeof valor === "string" && /^[1-9]\d*$/.test(valor);
}

function erroDuplicado(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error
    && error.code === "23505";
}

router.get("/modelos", async (_req, res) => {
  try {
    const result = await pool.query<EtiquetaModeloLinha>(
      `SELECT id::text, nome, largura_mm AS "larguraMm", altura_mm AS "alturaMm",
        criado_em AS "criadoEm", atualizado_em AS "atualizadoEm"
       FROM public.etiqueta_modelos
       ORDER BY nome`,
    );
    return res.json({ data: result.rows });
  } catch (error) {
    console.error("Erro ao listar modelos de etiquetas:", error);
    return res.status(500).json({ mensagem: "Não foi possível carregar os modelos de etiquetas." });
  }
});

router.post("/modelos", exigirCargos("administrador", "gerente"), async (req, res) => {
  const { nome, larguraMm, alturaMm } = req.body ?? {};
  if (!nomeValido(nome)) {
    return res.status(400).json({ mensagem: "Informe um nome com 2 a 80 caracteres." });
  }
  if (!dimensoesValidas(larguraMm, alturaMm)) {
    return res.status(400).json({ mensagem: "Use largura de 75 a 194 mm e altura de 30 a 281 mm." });
  }

  try {
    const modelo = await executarComHistorico(req, async (client, registrar) => {
      const result = await client.query<EtiquetaModeloLinha>(
        `INSERT INTO public.etiqueta_modelos
          (nome, largura_mm, altura_mm, criado_por, atualizado_por)
         VALUES ($1, $2, $3, $4, $4)
         RETURNING id::text, nome, largura_mm AS "larguraMm", altura_mm AS "alturaMm",
          criado_em AS "criadoEm", atualizado_em AS "atualizadoEm"`,
        [nome.trim(), larguraMm, alturaMm, req.usuario!.id],
      );
      const item = result.rows[0];
      if (!item) throw new Error("O modelo criado não foi retornado pelo banco.");
      const snapshot = await client.query(
        "SELECT to_jsonb(m) AS registro FROM public.etiqueta_modelos m WHERE id = $1",
        [item.id],
      );
      await registrar({
        entidade: "etiqueta_modelo",
        entidadeId: item.id,
        acao: "criar",
        descricao: `Criou o modelo de etiqueta ${item.nome} (${item.larguraMm} × ${item.alturaMm} mm).`,
        antes: null,
        depois: snapshot.rows[0].registro,
      });
      return item;
    });
    return res.status(201).json({ data: modelo });
  } catch (error) {
    if (erroDuplicado(error)) {
      return res.status(409).json({ mensagem: "Já existe um modelo com esse nome." });
    }
    console.error("Erro ao criar modelo de etiqueta:", error);
    return res.status(500).json({ mensagem: "Não foi possível criar o modelo de etiqueta." });
  }
});

router.put("/modelos/:id", exigirCargos("administrador", "gerente"), async (req, res) => {
  const id = req.params.id;
  const { nome, larguraMm, alturaMm } = req.body ?? {};
  if (!idValido(id)) {
    return res.status(400).json({ mensagem: "Identificador do modelo inválido." });
  }
  if (!nomeValido(nome)) {
    return res.status(400).json({ mensagem: "Informe um nome com 2 a 80 caracteres." });
  }
  if (!dimensoesValidas(larguraMm, alturaMm)) {
    return res.status(400).json({ mensagem: "Use largura de 75 a 194 mm e altura de 30 a 281 mm." });
  }

  try {
    const modelo = await executarComHistorico(req, async (client, registrar) => {
      const anterior = await client.query(
        "SELECT to_jsonb(m) AS registro FROM public.etiqueta_modelos m WHERE id = $1 FOR UPDATE",
        [id],
      );
      if (!anterior.rowCount) return null;
      const result = await client.query<EtiquetaModeloLinha>(
        `UPDATE public.etiqueta_modelos
         SET nome = $1, largura_mm = $2, altura_mm = $3,
             atualizado_por = $4, atualizado_em = now()
         WHERE id = $5
         RETURNING id::text, nome, largura_mm AS "larguraMm", altura_mm AS "alturaMm",
          criado_em AS "criadoEm", atualizado_em AS "atualizadoEm"`,
        [nome.trim(), larguraMm, alturaMm, req.usuario!.id, id],
      );
      const item = result.rows[0];
      if (!item) throw new Error("O modelo editado não foi retornado pelo banco.");
      const depois = await client.query(
        "SELECT to_jsonb(m) AS registro FROM public.etiqueta_modelos m WHERE id = $1",
        [item.id],
      );
      await registrar({
        entidade: "etiqueta_modelo",
        entidadeId: item.id,
        acao: "editar",
        descricao: `Editou o modelo de etiqueta ${item.nome} (${item.larguraMm} × ${item.alturaMm} mm).`,
        antes: anterior.rows[0].registro,
        depois: depois.rows[0].registro,
      });
      return item;
    });
    if (!modelo) return res.status(404).json({ mensagem: "Modelo de etiqueta não encontrado." });
    return res.json({ data: modelo });
  } catch (error) {
    if (erroDuplicado(error)) {
      return res.status(409).json({ mensagem: "Já existe um modelo com esse nome." });
    }
    console.error("Erro ao editar modelo de etiqueta:", error);
    return res.status(500).json({ mensagem: "Não foi possível editar o modelo de etiqueta." });
  }
});

router.delete("/modelos/:id", exigirCargos("administrador", "gerente"), async (req, res) => {
  const id = req.params.id;
  if (!idValido(id)) {
    return res.status(400).json({ mensagem: "Identificador do modelo inválido." });
  }

  try {
    const removido = await executarComHistorico(req, async (client, registrar) => {
      const anterior = await client.query(
        "SELECT to_jsonb(m) AS registro FROM public.etiqueta_modelos m WHERE id = $1 FOR UPDATE",
        [id],
      );
      if (!anterior.rowCount) return false;
      const registro = anterior.rows[0].registro as Record<string, unknown>;
      await client.query("DELETE FROM public.etiqueta_modelos WHERE id = $1", [id]);
      await registrar({
        entidade: "etiqueta_modelo",
        entidadeId: id,
        acao: "excluir",
        descricao: `Excluiu o modelo de etiqueta ${String(registro.nome)}.`,
        antes: registro,
        depois: null,
      });
      return true;
    });
    if (!removido) return res.status(404).json({ mensagem: "Modelo de etiqueta não encontrado." });
    return res.json({ data: { id } });
  } catch (error) {
    console.error("Erro ao excluir modelo de etiqueta:", error);
    return res.status(500).json({ mensagem: "Não foi possível excluir o modelo de etiqueta." });
  }
});

export default router;
