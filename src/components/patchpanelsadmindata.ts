export interface PatchPanelAdmin {
  id: string;
  nome: string;
  rackId: string;
  portasTotal: number;
  categoria: string;
}

// Dados enviados pelo formulário (o id é gerado pelo sistema)
export type DadosPatchPanel = Omit<PatchPanelAdmin, "id">;

// O local é derivado do rack associado.