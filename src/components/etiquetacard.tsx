import { QrCode } from "lucide-react";
import type { EtiquetaView } from "./inventarioviews";

function EtiquetaCard({ ponto, local, patchPanelPorta, switchPorta, categoria }: EtiquetaView) {
  return (
    <div className="border border-dashed border-slate-300 rounded-xl p-4 flex items-start justify-between">
      <div>
        <p className="font-bold">{ponto}</p>
        <p className="text-sm text-muted-foreground mb-2">{local}</p>
        <p className="text-sm">
          {patchPanelPorta} <span className="text-muted-foreground">→</span> {switchPorta}
        </p>
        <p className="text-sm text-blue-600 font-medium">{categoria}</p>
      </div>

      <QrCode className="text-slate-400 shrink-0" size={40} strokeWidth={1.5} />
    </div>
  );
}

export default EtiquetaCard;