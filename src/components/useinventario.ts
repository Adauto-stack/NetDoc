import { useMemo } from "react";
import { useEquipamentos } from "./equipamentoscontexto";
import { montarVisoes, type VisoesDoInventario } from "./inventarioviews";

// Hook usado por todas as páginas públicas: lê o store de Configurações e devolve
// os dados já calculados (ocupação, totais, listas). Quando o backend existir,
// só o store muda; as páginas continuam usando este hook.
export function useInventario(): VisoesDoInventario {
  const { locais, racks, pontos, switches, patchPanels, testes, dispositivos } = useEquipamentos();

  return useMemo(
    () => montarVisoes({ locais, racks, pontos, switches, patchPanels, dispositivos }, testes),
    [locais, racks, pontos, switches, patchPanels, dispositivos, testes]
  );
}