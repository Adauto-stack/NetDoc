import PatchPanelCard from "./patchpanelcard";
import { patchPanels } from "./patchpaneldata";

function PatchPanelGrid() {
  return (
    <div className="grid w-full grid-cols-1 gap-4 px-2 py-4 sm:grid-cols-2 sm:px-4 xl:grid-cols-4">
      {patchPanels.map((pp) => (
        <PatchPanelCard key={pp.id} {...pp} />
      ))}
    </div>
  );
}

export default PatchPanelGrid;
