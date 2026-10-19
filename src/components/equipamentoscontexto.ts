import { createContext, useContext } from "react";
import type { SwitchAdmin, DadosSwitch } from "./switchesadmindata";
import type { PatchPanelAdmin, DadosPatchPanel } from "./patchpanelsadmindata";
import type { PontoAdmin } from "./pontosadmindata";
import type { ModoDeSalvar, Resultado } from "./equipamentosregra";

// Inventário compartilhado: switches, patch panels e pontos de rede.
// (O nome "Equipamentos" ficou do início; ele agora também guarda os pontos.)
export interface EquipamentosContexto {
  switches: SwitchAdmin[];
  patchPanels: PatchPanelAdmin[];
  pontos: PontoAdmin[];
  // Sem id = cadastra; com id = edita. As regras de negócio rodam aqui dentro.
  salvarSwitch: (dados: DadosSwitch, id?: string) => Resultado;
  excluirSwitch: (id: string) => Resultado;
  salvarPatchPanel: (dados: DadosPatchPanel, id?: string) => Resultado;
  excluirPatchPanel: (id: string) => Resultado;
  // No ponto, o código (id) é informado pelo técnico e não muda depois de criado.
  salvarPonto: (dados: PontoAdmin, modo: ModoDeSalvar) => Resultado;
  excluirPonto: (id: string) => Resultado;
}

export const EquipamentosCtx = createContext<EquipamentosContexto | null>(null);

export function useEquipamentos(): EquipamentosContexto {
  const contexto = useContext(EquipamentosCtx);
  if (!contexto) {
    throw new Error("useEquipamentos precisa estar dentro de <EquipamentosProvider>.");
  }
  return contexto;
}