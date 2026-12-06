import type { Request } from "express";
import type { PoolClient } from "pg";
import pool from "./db";

export type EntidadeHistorico =
  | "local"
  | "rack"
  | "switch"
  | "patch_panel"
  | "ponto_rede"
  | "dispositivo"
  | "teste"
  | "topologia"
  | "etiqueta_modelo"
  | "cabeamento";

export type AcaoHistorico = "criar" | "editar" | "excluir" | "desativar" | "layout";

export interface EntradaHistorico {
  entidade: EntidadeHistorico;
  entidadeId: string;
  acao: AcaoHistorico;
  descricao: string;
  antes: unknown | null;
  depois: unknown | null;
}

export async function executarComHistorico<T>(
  req: Request,
  executar: (
    client: PoolClient,
    registrar: (entrada: EntradaHistorico) => Promise<void>,
  ) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const resultado = await executar(client, (entrada) => gravarHistorico(client, req, entrada));
    await client.query("COMMIT");
    return resultado;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function gravarHistorico(
  client: PoolClient,
  req: Request,
  entrada: EntradaHistorico,
) {
  const usuario = req.usuario;
  if (!usuario || (usuario.cargo !== "administrador" && usuario.cargo !== "gerente")) {
    throw new Error("Não foi possível registrar o histórico sem um técnico autenticado.");
  }
  await client.query(
    `INSERT INTO public.historico_acoes
      (entidade, entidade_id, acao, descricao, antes, depois, usuario_id, usuario_nome, usuario_cargo)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7, $8, $9)`,
    [
      entrada.entidade,
      entrada.entidadeId,
      entrada.acao,
      entrada.descricao,
      entrada.antes === null ? null : JSON.stringify(entrada.antes),
      entrada.depois === null ? null : JSON.stringify(entrada.depois),
      usuario.id,
      usuario.nome,
      usuario.cargo,
    ],
  );
}
