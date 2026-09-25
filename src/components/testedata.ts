import type { Resultado } from "./resultadobadge";

export interface Laudo {
  id: string;
  ponto: string;
  norma: string;
  next: string;
  atenuacao: string;
  data: string;
  tecnico: string;
  resultado: Resultado;
}

// Dados fictícios - trocar pela chamada de API quando o backend estiver pronto
export const testesStats = {
  realizados: 127,
  pass: 118,
  fail: 9,
  certificadora: "Certificadora Fluke DSX-8000",
};

export const laudos: Laudo[] = [
  { id: "TST-1001", ponto: "PT-001", norma: "TIA-568.2-D", next: "39.2 dB", atenuacao: "8.4 dB", data: "12/08/2026", tecnico: "R. Lima", resultado: "PASS" },
  { id: "TST-1002", ponto: "PT-002", norma: "TIA-568.2-D", next: "41.0 dB", atenuacao: "7.9 dB", data: "12/08/2026", tecnico: "R. Lima", resultado: "PASS" },
  { id: "TST-1003", ponto: "PT-003", norma: "TIA-568.2-D", next: "27.4 dB", atenuacao: "14.2 dB", data: "12/08/2026", tecnico: "R. Lima", resultado: "FAIL" },
  { id: "TST-1004", ponto: "PT-004", norma: "ISO 11801 Cat6A", next: "44.8 dB", atenuacao: "6.1 dB", data: "13/08/2026", tecnico: "A. Souza", resultado: "PASS" },
  { id: "TST-1005", ponto: "PT-007", norma: "TIA-568.2-D", next: "22.9 dB", atenuacao: "18.7 dB", data: "13/08/2026", tecnico: "A. Souza", resultado: "FAIL" },
  { id: "TST-1006", ponto: "PT-009", norma: "ISO 11801 Cat6A", next: "45.5 dB", atenuacao: "5.8 dB", data: "14/08/2026", tecnico: "A. Souza", resultado: "PASS" },
  { id: "TST-1007", ponto: "PT-011", norma: "TIA-568.2-D", next: "38.6 dB", atenuacao: "9.3 dB", data: "14/08/2026", tecnico: "M. Costa", resultado: "PASS" },
  { id: "TST-1008", ponto: "PT-014", norma: "TIA-568.2-D", next: "37.1 dB", atenuacao: "10.1 dB", data: "15/08/2026", tecnico: "M. Costa", resultado: "PASS" },
];