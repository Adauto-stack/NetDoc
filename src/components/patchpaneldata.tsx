export interface PatchPanel {
  id: string;
  rack: string;
  local: string;
  portasUsadas: number;
  portasTotal: number;
  categoria: string;
}

// Dados fictícios - trocar pela chamada de API quando o backend estiver pronto
export const patchPanels: PatchPanel[] = [
  { id: "PP-A1", rack: "RACK-A", local: "Andar 1 - Térreo", portasUsadas: 18, portasTotal: 24, categoria: "Cat6" },
  { id: "PP-A2", rack: "RACK-A", local: "Andar 1 - Lab", portasUsadas: 21, portasTotal: 24, categoria: "Cat6A" },
  { id: "PP-B1", rack: "RACK-B", local: "Andar 2 - Administrativo", portasUsadas: 30, portasTotal: 48, categoria: "Cat6" },
  { id: "PP-B2", rack: "RACK-B", local: "Andar 2 - Superior", portasUsadas: 11, portasTotal: 24, categoria: "Cat6A" },
  { id: "PP-C1", rack: "RACK-C", local: "Andar 1 - Externo", portasUsadas: 16, portasTotal: 24, categoria: "Cat6" },
  { id: "PP-C2", rack: "RACK-C", local: "Andar 1 - Térreo", portasUsadas: 9, portasTotal: 24, categoria: "Cat5e" },
];