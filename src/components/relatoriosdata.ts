export interface AvancoSemanal {
  semana: string;
  instalados: number;
  certificados: number;
}

export interface Documento {
  id: string;
  nome: string;
  tipo: "XLSX" | "PDF";
  dataExportacao: string;
}

// Dados fictícios - trocar pela chamada de API quando o backend estiver pronto
export const avancoInstalacao: AvancoSemanal[] = [
  { semana: "S1", instalados: 8, certificados: 5 },
  { semana: "S2", instalados: 35, certificados: 25 },
  { semana: "S3", instalados: 68, certificados: 55 },
  { semana: "S4", instalados: 95, certificados: 80 },
  { semana: "S5", instalados: 125, certificados: 105 },
  { semana: "S6", instalados: 150, certificados: 128 },
];

export const documentos: Documento[] = [
  { id: "doc-1", nome: "Inventário de pontos de rede", tipo: "XLSX", dataExportacao: "19/08/2026" },
  { id: "doc-2", nome: "Laudos de certificação consolidados", tipo: "PDF", dataExportacao: "19/08/2026" },
  { id: "doc-3", nome: "Mapa de portas dos switches", tipo: "PDF", dataExportacao: "19/08/2026" },
  { id: "doc-4", nome: "Memorial descritivo do projeto", tipo: "PDF", dataExportacao: "19/08/2026" },
];