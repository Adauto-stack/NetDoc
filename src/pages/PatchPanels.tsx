import { useState } from "react";
import Layout from "../components/layout";
import PatchPanelGrid from "../components/patchpanelgrid";
import PatchPanelTable from "../components/patchpaneltable";
import { DetalheEquipamentoSelecionado } from "../components/detalhesinfraestrutura";

function PatchPanels() {
  const [equipamentoSelecionadoId, setEquipamentoSelecionadoId] = useState<string | null>(null);

  return (
    <div className="w-full space-y-4 p-2 sm:p-4">
      <Layout Titulo="Patch Panels" descricao="Distribuição e ocupação por rack" />
      <div className="w-full min-w-0 px-2 sm:px-0">
        <PatchPanelGrid
          equipamentoSelecionadoId={equipamentoSelecionadoId}
          aoSelecionar={(id) => setEquipamentoSelecionadoId((atual) => atual === id ? null : id)}
        />
        {equipamentoSelecionadoId && (
          <DetalheEquipamentoSelecionado
            tipo="patch"
            equipamentoId={equipamentoSelecionadoId}
            aoFechar={() => setEquipamentoSelecionadoId(null)}
          />
        )}
      </div>
      <div className="w-full min-w-0 px-2 pb-4 sm:px-0">
        <PatchPanelTable
          equipamentoSelecionadoId={equipamentoSelecionadoId}
          aoSelecionar={(id) => setEquipamentoSelecionadoId((atual) => atual === id ? null : id)}
        />
      </div>
    </div>
  );
}

export default PatchPanels;