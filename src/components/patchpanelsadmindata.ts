export interface PatchPanelAdmin {
  id: string;
  nome: string;
  rackId: string;
  portasTotal: number;
  categoria: string;
}

// Dados enviados pelo formulário (o id é gerado pelo sistema)
export type DadosPatchPanel = Omit<PatchPanelAdmin, "id">;

// O local do patch panel é o local do rack onde ele está instalado, por isso não é guardado aqui.
// Dados fictícios iniciais - trocar pela chamada de API quando o backend estiver pronto
export const patchPanelsIniciais: PatchPanelAdmin[] = [
  { id: "PP-A1", nome: "PP-A1", rackId: "RACK-A", portasTotal: 24, categoria: "Cat6" },
  { id: "PP-A2", nome: "PP-A2", rackId: "RACK-A", portasTotal: 24, categoria: "Cat6A" },
  { id: "PP-B1", nome: "PP-B1", rackId: "RACK-B", portasTotal: 48, categoria: "Cat6" },
  { id: "PP-C1", nome: "PP-C1", rackId: "RACK-C", portasTotal: 24, categoria: "Cat6" },
];