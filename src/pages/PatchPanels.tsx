import Layout from "../components/layout";
import PatchPanelGrid from "../components/patchpanelgrid";
import PatchPanelTable from "../components/patchpaneltable";

function PatchPanels() {
  return (
    <div>
      <Layout Titulo="Patch Panels" descricao="Distribuição e ocupação por rack" />
      <PatchPanelGrid />
      <PatchPanelTable />
    </div>
  );
}

export default PatchPanels;