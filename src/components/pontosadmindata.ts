import type { Status } from "./statusbadge";

export interface PontoAdmin {
  id: string; // código do ponto (ex: PT-001): identifica o ponto e é a referência usada pelos laudos
  localId: string;
  patchPanelId: string;
  portaPP: number;
  switchId: string;
  portaSW: number;
  categoria: string;
  status: Status;
}

export const STATUS_DE_PONTO: Status[] = ["Ativo", "Inativo", "Defeito", "Reservado"];

// Dados fictícios iniciais - trocar pela chamada de API quando o backend estiver pronto
export const pontosIniciais: PontoAdmin[] = [
  { id: "PT-001", localId: "LOC-001", patchPanelId: "PP-A1", portaPP: 1, switchId: "SW-A1", portaSW: 1, categoria: "Cat6", status: "Ativo" },
  { id: "PT-002", localId: "LOC-001", patchPanelId: "PP-A1", portaPP: 2, switchId: "SW-A1", portaSW: 2, categoria: "Cat6", status: "Ativo" },
  { id: "PT-003", localId: "LOC-001", patchPanelId: "PP-A1", portaPP: 3, switchId: "SW-A1", portaSW: 3, categoria: "Cat6", status: "Inativo" },
  { id: "PT-004", localId: "LOC-002", patchPanelId: "PP-A2", portaPP: 4, switchId: "SW-A2", portaSW: 12, categoria: "Cat6A", status: "Ativo" },
  { id: "PT-005", localId: "LOC-002", patchPanelId: "PP-A2", portaPP: 5, switchId: "SW-A2", portaSW: 13, categoria: "Cat6A", status: "Ativo" },
  { id: "PT-006", localId: "LOC-003", patchPanelId: "PP-B1", portaPP: 7, switchId: "SW-B1", portaSW: 7, categoria: "Cat6", status: "Ativo" },
  { id: "PT-007", localId: "LOC-004", patchPanelId: "PP-B1", portaPP: 8, switchId: "SW-B1", portaSW: 8, categoria: "Cat6", status: "Defeito" },
  { id: "PT-008", localId: "LOC-005", patchPanelId: "PP-B1", portaPP: 9, switchId: "SW-B1", portaSW: 9, categoria: "Cat6", status: "Reservado" },
];

// Sugere o próximo código livre (ex: PT-009) para já vir preenchido no formulário
export function proximoIdDePonto(pontos: PontoAdmin[]) {
  const maior = pontos.reduce((max, ponto) => {
    const numero = parseInt(ponto.id.replace(/\D/g, ""), 10);
    return Number.isNaN(numero) ? max : Math.max(max, numero);
  }, 0);

  return `PT-${String(maior + 1).padStart(3, "0")}`;
}