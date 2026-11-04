import { Card } from "@/components/ui/card";
import type { PatchPanelView } from "./inventarioviews";
import { calcularPercentual, corDaBarra } from "./patchpanelutils";

function PatchPanelCard({
  nome,
  rack,
  local,
  portasUsadas,
  portasTotal,
  categoria,
  selecionado = false,
  aoSelecionar,
}: PatchPanelView & { selecionado?: boolean; aoSelecionar?: () => void }) {
  const percentual = calcularPercentual(portasUsadas, portasTotal);

  return (
    <Card
      className={`${aoSelecionar ? "cursor-pointer transition-shadow hover:shadow-md" : ""} p-5 ${selecionado ? "ring-2 ring-blue-500" : ""}`}
      role={aoSelecionar ? "button" : undefined}
      tabIndex={aoSelecionar ? 0 : undefined}
      aria-pressed={aoSelecionar ? selecionado : undefined}
      onClick={aoSelecionar}
      onKeyDown={aoSelecionar ? (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          aoSelecionar();
        }
      } : undefined}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-blue-600 font-semibold text-lg">{nome}</span>
        <span className="bg-slate-100 text-slate-600 text-xs font-medium px-2 py-1 rounded-md">
          {rack}
        </span>
      </div>

      <p className="text-sm text-muted-foreground mb-4">{local}</p>

      <div className="flex items-end justify-between mb-2">
        <div>
          <span className="text-2xl font-bold">{portasUsadas}</span>
          <span className="text-sm text-muted-foreground"> / {portasTotal} portas documentadas</span>
        </div>
        <span className="bg-slate-100 text-slate-700 text-xs font-medium px-2 py-1 rounded-md">
          {categoria}
        </span>
      </div>

      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full ${corDaBarra(percentual)}`}
            style={{ width: `${percentual}%` }}
          />
        </div>
        <span className="text-xs text-muted-foreground w-9 text-right">{percentual}%</span>
      </div>

      <div className="grid grid-cols-12 gap-1">
        {Array.from({ length: portasTotal }).map((_, index) => (
          <span
            key={index}
            className={`h-2 rounded-sm ${index < portasUsadas ? "bg-blue-600" : "bg-slate-100"}`}
          />
        ))}
      </div>
    </Card>
  );
}

export default PatchPanelCard;