export interface PatchPanelAdmin {
  id: string;
  nome: string;
  rackId: string;
  localId: string;
  portasTotal: number;
  categoria: string;
}

// Dados fictícios - trocar pela chamada de API quando o backend estiver pronto
export const patchPanelsAdmin: PatchPanelAdmin[] = [
  { id: "PP-A1", nome: "PP-A1", rackId: "RACK-A", localId: "LOC-001", portasTotal: 24, categoria: "Cat6" },
  { id: "PP-A2", nome: "PP-A2", rackId: "RACK-A", localId: "LOC-002", portasTotal: 24, categoria: "Cat6A" },
  { id: "PP-B1", nome: "PP-B1", rackId: "RACK-B", localId: "LOC-004", portasTotal: 48, categoria: "Cat6" },
  { id: "PP-C1", nome: "PP-C1", rackId: "RACK-C", localId: "LOC-006", portasTotal: 24, categoria: "Cat6" },
];