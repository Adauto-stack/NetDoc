export interface Local {
  id: string;
  nome: string;
  bloco: string;
  descricao: string;
}

// Dados fictícios - trocar pela chamada de API quando o backend estiver pronto
export const locais: Local[] = [
  { id: "LOC-001", nome: "Sala Técnica", bloco: "Bloco A", descricao: "Sala onde fica o rack principal" },
  { id: "LOC-002", nome: "Laboratório de Informática", bloco: "Bloco A", descricao: "Laboratório com 20 computadores" },
  { id: "LOC-003", nome: "Biblioteca", bloco: "Bloco B", descricao: "" },
  { id: "LOC-004", nome: "Secretaria", bloco: "Bloco B", descricao: "" },
  { id: "LOC-005", nome: "Diretoria", bloco: "Bloco B", descricao: "" },
  { id: "LOC-006", nome: "Depósito", bloco: "Bloco C", descricao: "" },
];