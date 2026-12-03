import type { SwitchStatus } from "./switchdata";

export interface SwitchAdmin {
  id: string;
  nome: string;
  modelo: string;
  rackId: string;
  rackPosicaoU: number | null;
  alturaU: number;
  ip: string;
  uplink: string;
  portasTotal: number;
  status: SwitchStatus;
  ativo?: boolean;
}

// Dados enviados pelo formulário (o id é gerado pelo sistema)
export type DadosSwitch = Omit<SwitchAdmin, "id">;

// The local is derived from the associated rack.