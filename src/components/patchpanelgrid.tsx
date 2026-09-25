import PatchPanelCard from "./patchpanelcard";
import { patchPanels } from "./patchpaneldata";

function PatchPanelGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-5">
      {patchPanels.map((pp) => (
        <PatchPanelCard key={pp.id} {...pp} />
      ))}
    </div>
  );
}

export default PatchPanelGrid;
