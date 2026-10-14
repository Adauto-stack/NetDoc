import Layout from "../components/layout";
import PatchPanelGrid from "../components/patchpanelgrid";
import PatchPanelTable from "../components/patchpaneltable";

function PatchPanels() {
  return (
    <div className="w-full space-y-4 p-2 sm:p-4">
      <Layout Titulo="Patch Panels" descricao="Distribuição e ocupação por rack" />
      <div className="w-full min-w-0 px-2 sm:px-0">
        <PatchPanelGrid />
      </div>
      <div className="w-full min-w-0 px-2 pb-4 sm:px-0">
        <PatchPanelTable />
      </div>
    </div>
  );
}

export default PatchPanels;