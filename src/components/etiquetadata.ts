export interface Etiqueta {
  ponto: string;
  local: string;
  patchPanelPorta: string;
  switchPorta: string;
  categoria: string;
}

// Dados fictícios - trocar pela chamada de API quando o backend estiver pronto
export const etiquetas: Etiqueta[] = [
  { ponto: "PT-001", local: "Sala 01 - Bloco A", patchPanelPorta: "PP-A1-01", switchPorta: "SW-A1-01", categoria: "Cat6" },
  { ponto: "PT-002", local: "Sala 02 - Bloco A", patchPanelPorta: "PP-A1-02", switchPorta: "SW-A1-02", categoria: "Cat6" },
  { ponto: "PT-003", local: "Sala 03 - Bloco A", patchPanelPorta: "PP-A1-03", switchPorta: "SW-A1-03", categoria: "Cat5e" },
  { ponto: "PT-004", local: "Laboratório de Informática", patchPanelPorta: "PP-A2-04", switchPorta: "SW-A2-12", categoria: "Cat6A" },
  { ponto: "PT-005", local: "Laboratório de Informática", patchPanelPorta: "PP-A2-05", switchPorta: "SW-A2-13", categoria: "Cat6A" },
  { ponto: "PT-006", local: "Biblioteca", patchPanelPorta: "PP-B1-07", switchPorta: "SW-B1-07", categoria: "Cat6" },
  { ponto: "PT-007", local: "Secretaria", patchPanelPorta: "PP-B1-08", switchPorta: "SW-B1-08", categoria: "Cat6" },
  { ponto: "PT-008", local: "Coordenação Pedagógica", patchPanelPorta: "PP-B1-09", switchPorta: "SW-B1-09", categoria: "Cat6" },
  { ponto: "PT-009", local: "Diretoria", patchPanelPorta: "PP-B2-02", switchPorta: "SW-B2-04", categoria: "Cat6A" },
];