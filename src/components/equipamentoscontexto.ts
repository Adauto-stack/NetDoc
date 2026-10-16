import { createContext, useContext } from "react";
import type { SwitchAdmin, DadosSwitch } from "./switchesadmindata";
import type { PatchPanelAdmin, DadosPatchPanel } from "./patchpanelsadmindata";
import type { Resultado } from "./equipamentosregra";

export interface EquipamentosContexto {
  switches: SwitchAdmin[];
  patchPanels: PatchPanelAdmin[];
  // Sem id = cadastra; com id = edita. As regras de negócio rodam aqui dentro.
  salvarSwitch: (dados: DadosSwitch, id?: string) => Resultado;
  excluirSwitch: (id: string) => Resultado;
  salvarPatchPanel: (dados: DadosPatchPanel, id?: string) => Resultado;
  excluirPatchPanel: (id: string) => Resultado;
}

export const EquipamentosCtx = createContext<EquipamentosContexto | null>(null);

export function useEquipamentos(): EquipamentosContexto {
  const contexto = useContext(EquipamentosCtx);
  if (!contexto) {
    throw new Error("useEquipamentos precisa estar dentro de <EquipamentosProvider>.");
  }
  return contexto;
}