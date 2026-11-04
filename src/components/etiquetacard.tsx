import { QRCodeSVG } from "qrcode.react";
import type { EtiquetaView } from "./inventarioviews";

interface EtiquetaCardProps extends EtiquetaView {
  modoSelecao: "unica" | "multiplas" | null;
  selecionada: boolean;
  aoAlternarSelecao: (id: string) => void;
}

function EtiquetaCard({
  dbId,
  ponto,
  local,
  patchPanelPorta,
  switchPorta,
  categoria,
  modoSelecao,
  selecionada,
  aoAlternarSelecao,
}: EtiquetaCardProps) {
  const urlDoPonto = new URL(
    `/pontos-de-rede/${encodeURIComponent(dbId)}`,
    window.location.origin,
  ).toString();

  return (
    <div className={`print-label flex items-start justify-between gap-3 rounded-xl border border-dashed border-slate-300 p-4 ${selecionada ? "print-include ring-2 ring-blue-500" : ""}`}>
      <div className="min-w-0">
        <p className="print-label-code font-bold">{ponto}</p>
        <p className="print-label-text mb-2 text-sm text-muted-foreground">{local}</p>
        <p className="print-label-text text-sm">
          {patchPanelPorta} <span className="text-muted-foreground">→</span> {switchPorta}
        </p>
        <p className="print-label-text text-sm font-medium text-blue-600">{categoria}</p>
      </div>
      {modoSelecao && (
        <label className="label-selector no-print flex shrink-0 cursor-pointer items-center gap-2 text-xs text-muted-foreground">
          <input
            type={modoSelecao === "unica" ? "radio" : "checkbox"}
            name={modoSelecao === "unica" ? "etiqueta-unica" : undefined}
            checked={selecionada}
            onChange={() => aoAlternarSelecao(dbId)}
            aria-label={`Selecionar etiqueta ${ponto}`}
          />
          Selecionar
        </label>
      )}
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