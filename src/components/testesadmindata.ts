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
}

// Dados fictícios - trocar pela chamada de API quando o backend estiver pronto
export const testesAdmin: TesteAdmin[] = [
  { id: "TST-1001", pontoId: "PT-001", norma: "TIA-568.2-D", next: 39.2, atenuacao: 8.4, data: "2026-08-12", tecnico: "R. Lima", resultado: "PASS" },
  { id: "TST-1002", pontoId: "PT-002", norma: "TIA-568.2-D", next: 41.0, atenuacao: 7.9, data: "2026-08-12", tecnico: "R. Lima", resultado: "PASS" },
  { id: "TST-1003", pontoId: "PT-003", norma: "TIA-568.2-D", next: 27.4, atenuacao: 14.2, data: "2026-08-12", tecnico: "R. Lima", resultado: "FAIL" },
  { id: "TST-1004", pontoId: "PT-004", norma: "ISO 11801 Cat6A", next: 44.8, atenuacao: 6.1, data: "2026-08-13", tecnico: "A. Souza", resultado: "PASS" },
  { id: "TST-1005", pontoId: "PT-007", norma: "TIA-568.2-D", next: 22.9, atenuacao: 18.7, data: "2026-08-13", tecnico: "A. Souza", resultado: "FAIL" },
  { id: "TST-1006", pontoId: "PT-006", norma: "TIA-568.2-D", next: 38.6, atenuacao: 9.3, data: "2026-08-14", tecnico: "A. Souza", resultado: "PASS" },
  { id: "TST-1007", pontoId: "PT-005", norma: "ISO 11801 Cat6A", next: 45.5, atenuacao: 5.8, data: "2026-08-14", tecnico: "M. Costa", resultado: "PASS" },
  { id: "TST-1008", pontoId: "PT-008", norma: "TIA-568.2-D", next: 37.1, atenuacao: 10.1, data: "2026-08-15", tecnico: "M. Costa", resultado: "PASS" },
];

export const normasDisponiveis = ["TIA-568.2-D", "ISO 11801 Cat6", "ISO 11801 Cat6A"];

// "2026-08-12" -> "12/08/2026"
export function formatarData(dataIso: string) {
  const [ano, mes, dia] = dataIso.split("-");
  return `${dia}/${mes}/${ano}`;
}

// Sugere o próximo ID livre (ex: TST-1009) para já vir preenchido no formulário
export function proximoIdDeTeste() {
  const maior = testesAdmin.reduce((max, teste) => {
    const numero = parseInt(teste.id.replace(/\D/g, ""), 10);
    return Number.isNaN(numero) ? max : Math.max(max, numero);
  }, 1000);

  return `TST-${maior + 1}`;
}

// Técnicos já registrados, usados como sugestão no formulário
export function tecnicosConhecidos() {
  return Array.from(new Set(testesAdmin.map((teste) => teste.tecnico)));
}