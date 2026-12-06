import { createContext, useContext } from "react";
import type { SwitchAdmin, DadosSwitch } from "./switchesadmindata";
import type { PatchPanelAdmin, DadosPatchPanel } from "./patchpanelsadmindata";
import type { PontoAdmin } from "./pontosadmindata";
import type { ModoDeSalvar, Resultado } from "./equipamentosregra";
import type { DispositivoRegistro, LocalRegistro, RackRegistro } from "./infraestruturaservice";
import type { TesteCertificacaoRegistro } from "./infraestruturaservice";

// Inventário compartilhado: switches, patch panels e pontos de rede.
// (O nome "Equipamentos" ficou do início; ele agora também guarda os pontos.)
export interface EquipamentosContexto {
  locais: LocalRegistro[];
  racks: RackRegistro[];
  dispositivos: DispositivoRegistro[];
  switches: SwitchAdmin[];
  patchPanels: PatchPanelAdmin[];
  pontos: PontoAdmin[];
  testes: TesteCertificacaoRegistro[];
  carregando: boolean;
  erroCarregamento: string | null;
  recarregar: () => Promise<void>;
  // Sem id = cadastra; com id = edita. As regras de negócio rodam aqui dentro.
  salvarSwitch: (dados: DadosSwitch, id?: string) => Promise<Resultado>;
  excluirSwitch: (id: string) => Promise<Resultado>;
  salvarPatchPanel: (dados: DadosPatchPanel, id?: string) => Promise<Resultado>;
  excluirPatchPanel: (id: string) => Promise<Resultado>;
  // No ponto, o código (id) é informado pelo técnico e não muda depois de criado.
  salvarPonto: (dados: PontoAdmin, modo: ModoDeSalvar) => Promise<Resultado>;
  excluirPonto: (id: string) => Promise<Resultado>;
  salvarTeste: (dados: Omit<TesteCertificacaoRegistro, "local" | "andar">, id?: string) => Promise<Resultado>;
  excluirTeste: (id: string) => Promise<Resultado>;
}

export const EquipamentosCtx = createContext<EquipamentosContexto | null>(null);

export function useEquipamentos(): EquipamentosContexto {
  const contexto = useContext(EquipamentosCtx);
  if (!contexto) {
    throw new Error("useEquipamentos precisa estar dentro de <EquipamentosProvider>.");
  }
  return contexto;
}