import { Card } from "@/components/ui/card";
import { StretchHorizontal } from "lucide-react";
import type { Rack } from "./rackdata";
import { calcularPercentual } from "./rackutils";

function RackCard({ id, local, tamanhoU, equipamentos, temperatura, ocupadoU }: Rack) {
  const percentual = calcularPercentual(ocupadoU, tamanhoU);

  return (
    <Card className="p-6">
      <div className="flex items-center gap-3 mb-5">
        <span className="bg-blue-50 text-blue-600 p-2 rounded-lg">
          <StretchHorizontal size={20} strokeWidth={2} />
        </span>
        <div>
          <p className="text-blue-600 font-semibold">{id}</p>
          <p className="text-sm text-muted-foreground">{local}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-5">
        <div className="bg-slate-50 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Tamanho</p>
          <p className="font-semibold">{tamanhoU}U</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Equip.</p>
          <p className="font-semibold">{equipamentos}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Temp.</p>
          <p className="font-semibold">{temperatura} °C</p>
        </div>
      </div>

      <p className="text-xs text-muted-foreground uppercase font-medium mb-2">
        Ocupação ({ocupadoU}U de {tamanhoU}U)
      </p>

      <div className="flex items-center gap-2 mb-4">
        <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full rounded-full bg-blue-600" style={{ width: `${percentual}%` }} />
        </div>
        <span className="text-xs text-muted-foreground w-9 text-right">{percentual}%</span>
      </div>

      <div className="space-y-1.5">
        {Array.from({ length: tamanhoU }).map((_, index) => (
          <div
            key={index}
            className={
              index < ocupadoU
                ? "h-3 rounded bg-blue-600"
                : "h-3 rounded border border-dashed border-slate-300"
            }
          />
        ))}
      </div>
    </Card>
  );
}

export default RackCard;