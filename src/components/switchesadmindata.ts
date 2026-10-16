import type { SwitchStatus } from "./switchdata";

export interface SwitchAdmin {
  id: string;
  nome: string;
  modelo: string;
  rackId: string;
  ip: string;
  uplink: string;
  portasTotal: number;
  status: SwitchStatus;
}

// Dados enviados pelo formulário (o id é gerado pelo sistema)
export type DadosSwitch = Omit<SwitchAdmin, "id">;

// O local do switch é o local do rack onde ele está instalado, por isso não é guardado aqui.
// Dados fictícios iniciais - trocar pela chamada de API quando o backend estiver pronto
export const switchesIniciais: SwitchAdmin[] = [
  { id: "SW-A1", nome: "SW-A1", modelo: "Cisco CBS350-24T", rackId: "RACK-A", ip: "10.10.1.11", uplink: "Fibra LC 1G", portasTotal: 24, status: "Online" },
  { id: "SW-A2", nome: "SW-A2", modelo: "Cisco CBS350-24P (PoE)", rackId: "RACK-A", ip: "10.10.1.12", uplink: "Fibra LC 1G", portasTotal: 24, status: "Online" },
  { id: "SW-B1", nome: "SW-B1", modelo: "TP-Link TL-SG3452", rackId: "RACK-B", ip: "10.10.1.21", uplink: "SFP+ 10G", portasTotal: 48, status: "Online" },
  { id: "SW-B2", nome: "SW-B2", modelo: "TP-Link TL-SG3428", rackId: "RACK-B", ip: "10.10.1.22", uplink: "SFP 1G", portasTotal: 24, status: "Manutenção" },
];