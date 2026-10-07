export interface RackAdmin {
  id: string;
  nome: string;
  localId: string;
  tamanhoU: number;
  temperatura: number;
}

// Dados fictícios - trocar pela chamada de API quando o backend estiver pronto
export const racksAdmin: RackAdmin[] = [
  { id: "RACK-A", nome: "RACK-A", localId: "LOC-001", tamanhoU: 24, temperatura: 23 },
  { id: "RACK-B", nome: "RACK-B", localId: "LOC-004", tamanhoU: 20, temperatura: 25 },
  { id: "RACK-C", nome: "RACK-C", localId: "LOC-006", tamanhoU: 12, temperatura: 27 },
];