export type TipoRelatorio =
  | "inventario-pontos"
  | "laudos-certificacao"
  | "mapa-portas-switches"
  | "memorial-descritivo";

export interface Documento {
  tipo: TipoRelatorio;
  titulo: string;
  formato: "XLSX" | "PDF";
  versoes: number;
  ultimaVersao: string | null;
}

export interface ResumoRelatorios {
  pontos: number;
  switches: number;
  testes: number;
  racks: number;
}

export interface VersaoDocumento {
  id: string;
  tipo: TipoRelatorio;
  titulo: string;
  observacao: string | null;
  nomeArquivo: string;
  mimeType: string;
  criadoEm: string;
  expiraEm: string | null;
  geradoPor: string | null;
  salvo: boolean;
  salvoPorAlguem: boolean;
  atual: boolean;
}
