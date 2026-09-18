export type SwitchStatus = "Online" | "Manutenção" | "Offline";

export interface SwitchEquipamento {
  id: string;
  modelo: string;
  rack: string;
  ip: string;
  uplink: string;
  portasUsadas: number;
  portasTotal: number;
  status: SwitchStatus;
}

// Dados fictícios - trocar pela chamada de API quando o backend estiver pronto
export const switches: SwitchEquipamento[] = [
  { id: "SW-A1", modelo: "Cisco CBS350-24T", rack: "RACK-A", ip: "10.10.1.11", uplink: "Fibra LC 1G", portasUsadas: 18, portasTotal: 24, status: "Online" },
  { id: "SW-A2", modelo: "Cisco CBS350-24P (PoE)", rack: "RACK-A", ip: "10.10.1.12", uplink: "Fibra LC 1G", portasUsadas: 21, portasTotal: 24, status: "Online" },
  { id: "SW-B1", modelo: "TP-Link TL-SG3452", rack: "RACK-B", ip: "10.10.1.21", uplink: "SFP+ 10G", portasUsadas: 30, portasTotal: 48, status: "Online" },
  { id: "SW-B2", modelo: "TP-Link TL-SG3428", rack: "RACK-B", ip: "10.10.1.22", uplink: "SFP 1G", portasUsadas: 11, portasTotal: 24, status: "Manutenção" },
  { id: "SW-C1", modelo: "Ubiquiti USW-24-PoE", rack: "RACK-C", ip: "10.10.1.31", uplink: "SFP+ 10G", portasUsadas: 25, portasTotal: 24, status: "Online" },
];