import { QRCodeSVG } from "qrcode.react";
import type { EtiquetaView } from "./inventarioviews";

function EtiquetaCard({ dbId, ponto, local, patchPanelPorta, switchPorta, categoria }: EtiquetaView) {
  const urlDoPonto = new URL(
    `/pontos-de-rede/${encodeURIComponent(dbId)}`,
    window.location.origin,
  ).toString();

  return (
    <div className="print-label flex items-start justify-between gap-3 rounded-xl border border-dashed border-slate-300 p-4">
      <div className="min-w-0">
        <p className="print-label-code font-bold">{ponto}</p>
        <p className="print-label-text mb-2 text-sm text-muted-foreground">{local}</p>
        <p className="print-label-text text-sm">
          {patchPanelPorta} <span className="text-muted-foreground">→</span> {switchPorta}
        </p>
        <p className="print-label-text text-sm font-medium text-blue-600">{categoria}</p>
      </div>
      <a
        href={urlDoPonto}
        className="print-qr shrink-0"
        aria-label={`Abrir informações de ${ponto}`}
        title={`Informações de ${ponto}`}
      >
        <QRCodeSVG value={urlDoPonto} size={88} level="M" includeMargin />
      </a>
    </div>
  );
}

export default EtiquetaCard;