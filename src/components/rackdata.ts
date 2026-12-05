export interface Rack {
  id: string;
  local: string;
  tamanhoU: number;
  equipamentos: number;
  temperatura: number;
  ocupadoU: number;
}

// Dados fictícios - trocar pela chamada de API quando o backend estiver pronto
export const racks: Rack[] = [
  { id: "RACK-A", local: "Andar 1 - Sala Técnica", tamanhoU: 24, equipamentos: 7, temperatura: 23, ocupadoU: 16 },
  { id: "RACK-B", local: "Andar 2 - Secretaria", tamanhoU: 20, equipamentos: 6, temperatura: 25, ocupadoU: 12 },
  { id: "RACK-C", local: "Andar 1 - Depósito", tamanhoU: 12, equipamentos: 4, temperatura: 27, ocupadoU: 8 },
];