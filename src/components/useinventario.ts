import { useMemo } from "react";
import { useEquipamentos } from "./equipamentoscontexto";
import { montarVisoes, type VisoesDoInventario } from "./inventarioviews";

// Hook usado por todas as páginas públicas: lê o store de Configurações e devolve
// os dados já calculados (ocupação, totais, listas). Quando o backend existir,
// só o store muda; as páginas continuam usando este hook.
export function useInventario(): VisoesDoInventario {
  const { pontos, switches, patchPanels } = useEquipamentos();

  return useMemo(
    () => montarVisoes({ pontos, switches, patchPanels }),
    [pontos, switches, patchPanels]
  );
}