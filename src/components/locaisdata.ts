export interface Local {
  id: string;
  nome: string;
  andar: "Andar 1" | "Andar 2";
  descricao: string;
}

// Dados fictícios - trocar pela chamada de API quando o backend estiver pronto
export const locais: Local[] = [
  { id: "LOC-001", nome: "Sala Técnica", andar: "Andar 1", descricao: "Sala onde fica o rack principal" },
  { id: "LOC-002", nome: "Laboratório de Informática", andar: "Andar 1", descricao: "Laboratório com 20 computadores" },
  { id: "LOC-003", nome: "Biblioteca", andar: "Andar 2", descricao: "" },
  { id: "LOC-004", nome: "Secretaria", andar: "Andar 2", descricao: "" },
  { id: "LOC-005", nome: "Diretoria", andar: "Andar 2", descricao: "" },
  { id: "LOC-006", nome: "Depósito", andar: "Andar 1", descricao: "" },
];