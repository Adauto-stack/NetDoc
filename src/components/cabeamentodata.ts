import type { Status } from "./statusbadge";

export type TipoCabo = "horizontal" | "backbone" | "patch_cord";
export type MeioCabo = "cobre" | "fibra_optica";
export type TipoExtremidadeCabo = "patch_panel" | "switch" | "dispositivo" | "ponto" | "outro";

export interface ExtremidadeCabo {
  tipo: TipoExtremidadeCabo;
  id: string | null;
  porta: number | null;
  descricao: string | null;
  label: string;
}

export interface CaboRegistro {
  id: string;
  codigo: string;
  tipo: TipoCabo;
  comprimentoM: number;
  status: Status;
  localOrigemId: string | null;
  localOrigemNome: string | null;
  rackOrigemId: string | null;
  rackOrigemNome: string | null;
  rackDestinoId: string | null;
  rackDestinoNome: string | null;
  rackId: string | null;
  rackNome: string | null;
  patchPanelId: string | null;
  patchPanelNome: string | null;
  portaPatchPanel: number | null;
  pontoRedeId: string | null;
  pontoRedeNome: string | null;
  meio: MeioCabo | null;
  categoria: string | null;
  tipoFibra: string | null;
  quantidadeFibras: number | null;
  terminacaoOrigem: string | null;
  terminacaoDestino: string | null;
  origem: ExtremidadeCabo | null;
  destino: ExtremidadeCabo | null;
}

export interface DadosCabo {
  codigo: string;
  tipo: TipoCabo;
  comprimentoM: number;
  status: Status;
  localOrigemId: string | null;
  rackOrigemId: string | null;
  rackDestinoId: string | null;
  rackId: string | null;
  patchPanelId: string | null;
  portaPatchPanel: number | null;
  pontoRedeId: string | null;
  meio: MeioCabo | null;
  categoria: string | null;
  tipoFibra: string | null;
  quantidadeFibras: number | null;
  terminacaoOrigem: string | null;
  terminacaoDestino: string | null;
  origem: Omit<ExtremidadeCabo, "label"> | null;
  destino: Omit<ExtremidadeCabo, "label"> | null;
}

export const ROTULOS_TIPO_CABO: Record<TipoCabo, string> = {
  horizontal: "Horizontal",
  backbone: "Vertical (Backbone)",
  patch_cord: "Patch Cord",
};

