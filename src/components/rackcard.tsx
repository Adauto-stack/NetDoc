import { Card } from "@/components/ui/card";
import { StretchHorizontal } from "lucide-react";
import type { RackView } from "./inventarioviews";

function RackCard({ nome, local, tamanhoU, temperatura, equipamentos }: RackView) {
  return (
    <Card className="p-6">
      <div className="flex items-center gap-3 mb-5">
        <span className="bg-blue-50 text-blue-600 p-2 rounded-lg">
          <StretchHorizontal size={20} strokeWidth={2} />
        </span>
        <div>
          <p className="text-blue-600 font-semibold">{nome}</p>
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
          <p className="font-semibold">{equipamentos.length}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Temp.</p>
          <p className="font-semibold">{temperatura == null ? "Não informado" : `${temperatura} °C`}</p>
        </div>
      </div>

      <p className="text-xs text-muted-foreground uppercase font-medium mb-2">Equipamentos no rack</p>

      {equipamentos.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum equipamento cadastrado neste rack.</p>
      ) : (
        <ul className="space-y-2">
          {equipamentos.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <p className="font-medium">{item.nome}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {item.tipo} · {item.detalhe}
                </p>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">{item.portas} portas</span>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 text-xs text-muted-foreground">
        A posição de cada equipamento em U ainda não foi cadastrada, por isso a ocupação do rack em U não é exibida.
      </p>
    </Card>
  );
}

export default RackCard;