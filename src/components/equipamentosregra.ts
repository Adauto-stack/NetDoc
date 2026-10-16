import { racksAdmin } from "./racksadmindata";
import type { SwitchAdmin, DadosSwitch } from "./switchesadmindata";
import type { PatchPanelAdmin, DadosPatchPanel } from "./patchpanelsadmindata";
import {
  erroDeReducao,
  pontosPorPortaDoPatchPanel,
  pontosPorPortaDoSwitch,
} from "./equipamentoshelpers";

// Faixa aceita de portas por equipamento (o banco tem a mesma regra em um CHECK)
export const PORTAS_MIN = 8;
export const PORTAS_MAX = 96;

export type Erros = Record<string, string>;
export type Resultado = { ok: true } | { ok: false; erros: Erros };

export const sucesso: Resultado = { ok: true };
export const falha = (erros: Erros): Resultado => ({ ok: false, erros });

export const CATEGORIAS = ["Cat5e", "Cat6", "Cat6A"];

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;

export function ipValido(ip: string) {
  return IPV4.test(ip.trim());
}

function mesmoTexto(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function validarFaixaDePortas(total: number): string | null {
  if (!Number.isInteger(total)) return "Informe o total de portas como número inteiro.";
  if (total < PORTAS_MIN) return `O mínimo é ${PORTAS_MIN} portas.`;
  if (total > PORTAS_MAX) return `O máximo é ${PORTAS_MAX} portas.`;
  return null;
}

// idAtual = id do equipamento que está sendo editado (undefined ao cadastrar)
export function validarSwitch(
  dados: DadosSwitch,
  idAtual: string | undefined,
  existentes: SwitchAdmin[]
): Erros {
  const erros: Erros = {};
  const outros = existentes.filter((s) => s.id !== idAtual);

  if (!dados.nome.trim()) erros.nome = "Informe o nome do switch.";
  else if (outros.some((s) => mesmoTexto(s.nome, dados.nome))) erros.nome = "Já existe um switch com esse nome.";

  if (!dados.modelo.trim()) erros.modelo = "Informe o modelo.";

  if (!racksAdmin.some((r) => r.id === dados.rackId)) erros.rackId = "Selecione um rack cadastrado.";

  if (!ipValido(dados.ip)) erros.ip = "IP inválido. Use o formato 10.10.1.11.";
  else if (outros.some((s) => s.ip.trim() === dados.ip.trim())) erros.ip = "Esse IP já está em uso por outro switch.";

  if (!dados.uplink.trim()) erros.uplink = "Informe o uplink.";

  const erroFaixa = validarFaixaDePortas(dados.portasTotal);
  if (erroFaixa) erros.portasTotal = erroFaixa;
  else if (idAtual) {
    const erroReducao = erroDeReducao(dados.portasTotal, pontosPorPortaDoSwitch(idAtual));
    if (erroReducao) erros.portasTotal = erroReducao;
  }

  return erros;
}

export function validarPatchPanel(
  dados: DadosPatchPanel,
  idAtual: string | undefined,
  existentes: PatchPanelAdmin[]
): Erros {
  const erros: Erros = {};
  const outros = existentes.filter((p) => p.id !== idAtual);

  if (!dados.nome.trim()) erros.nome = "Informe o nome do patch panel.";
  else if (outros.some((p) => mesmoTexto(p.nome, dados.nome))) erros.nome = "Já existe um patch panel com esse nome.";

  if (!racksAdmin.some((r) => r.id === dados.rackId)) erros.rackId = "Selecione um rack cadastrado.";

  if (!CATEGORIAS.includes(dados.categoria)) erros.categoria = "Selecione a categoria.";

  const erroFaixa = validarFaixaDePortas(dados.portasTotal);
  if (erroFaixa) erros.portasTotal = erroFaixa;
  else if (idAtual) {
    const erroReducao = erroDeReducao(dados.portasTotal, pontosPorPortaDoPatchPanel(idAtual));
    if (erroReducao) erros.portasTotal = erroReducao;
  }

  return erros;
}

// Exclusão protegida: equipamento com pontos associados não pode ser removido
export function erroAoExcluirSwitch(id: string): string | null {
  const quantidade = pontosPorPortaDoSwitch(id).size;
  return quantidade > 0
    ? `Não é possível excluir: há ${quantidade} ponto(s) de rede associado(s) a este switch.`
    : null;
}

export function erroAoExcluirPatchPanel(id: string): string | null {
  const quantidade = pontosPorPortaDoPatchPanel(id).size;
  return quantidade > 0
    ? `Não é possível excluir: há ${quantidade} ponto(s) de rede associado(s) a este patch panel.`
    : null;
}