import PatchPanelCard from "./patchpanelcard";
import { useInventario } from "./useinventario";
import EstadoVazio from "./estadovazio";

function PatchPanelGrid({
  equipamentoSelecionadoId,
  aoSelecionar,
}: {
  equipamentoSelecionadoId: string | null;
  aoSelecionar: (id: string) => void;
}) {
  const { patchPanels } = useInventario();

  if (patchPanels.length === 0) {
    return (
      <div className="p-5">
        <EstadoVazio mensagem="Nenhum patch panel cadastrado." aba="equipamentos" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-5">
      {patchPanels.map((pp) => (
        <PatchPanelCard
          key={pp.id}
          {...pp}
          selecionado={equipamentoSelecionadoId === pp.id}
          aoSelecionar={() => aoSelecionar(pp.id)}
        />
      ))}
    </div>
  );
}

export default PatchPanelGrid;