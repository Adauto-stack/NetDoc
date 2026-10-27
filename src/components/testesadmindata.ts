import type { Resultado } from "./resultadobadge";

export interface TesteAdmin {
  id: string;
  pontoId: string;
  norma: string;
  next: number;
  atenuacao: number;
  data: string; // formato ISO (AAAA-MM-DD), o mesmo do <input type="date">
  tecnico: string;
  resultado: Resultado;
  local?: string;
  bloco?: string;
}

export const testesAdmin: TesteAdmin[] = [];

export const normasDisponiveis = ["TIA-568.2-D", "ISO 11801 Cat6", "ISO 11801 Cat6A"];

// "2026-08-12" -> "12/08/2026"
export function formatarData(dataIso: string) {
  const [ano, mes, dia] = dataIso.split("-");
  return `${dia}/${mes}/${ano}`;
}

// Sugere o próximo ID livre (ex: TST-1009) para já vir preenchido no formulário
export function proximoIdDeTeste(testes: TesteAdmin[] = []) {
  const maior = testes.reduce((max, teste) => {
    const numero = parseInt(teste.id.replace(/\D/g, ""), 10);
    return Number.isNaN(numero) ? max : Math.max(max, numero);
  }, 1000);

  return `TST-${maior + 1}`;
}

// Técnicos já registrados, usados como sugestão no formulário
export function tecnicosConhecidos(testes: TesteAdmin[] = []) {
  return Array.from(new Set(testes.map((teste) => teste.tecnico)));
}