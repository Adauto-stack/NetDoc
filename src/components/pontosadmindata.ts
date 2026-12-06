import type { Status } from "./statusbadge";

export interface PontoAdmin {
  id: string; // código do ponto (ex: PT-001): identifica o ponto e é a referência usada pelos laudos
  dbId?: string;
  localId: string | null;
  patchPanelId: string | null;
  portaPP: number | null;
  switchId: string | null;
  portaSW: number | null;
  categoria: string;
  status: Status;
  ativo?: boolean;
}

export const STATUS_DE_PONTO: Status[] = ["Ativo", "Inativo", "Defeito", "Reservado"];

// Sugere o próximo código livre (ex: PT-009) para já vir preenchido no formulário
export function proximoIdDePonto(pontos: PontoAdmin[]) {
  const maior = pontos.reduce((max, ponto) => {
    const numero = parseInt(ponto.id.replace(/\D/g, ""), 10);
    return Number.isNaN(numero) ? max : Math.max(max, numero);
  }, 0);

  return `PT-${String(maior + 1).padStart(3, "0")}`;
}