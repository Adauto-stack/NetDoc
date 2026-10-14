import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { patchPanels } from "./patchpaneldata";
import { calcularPercentual, corDaBarra } from "./patchpanelutils";

function PatchPanelTable() {
  return (
    <Card className="w-full p-4 sm:p-6">
      <CardHeader className="mb-4 p-0">
        <CardTitle>Resumo geral</CardTitle>
        <CardDescription>Total de portas documentadas</CardDescription>
      </CardHeader>

      <CardContent className="p-0">
        <div className="w-full overflow-x-auto">
          <table className="min-w-[640px] w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                <th className="py-3 pr-4 font-medium">Patch Panel</th>
                <th className="py-3 pr-4 font-medium">Rack</th>
                <th className="py-3 pr-4 font-medium">Local</th>
                <th className="py-3 pr-4 font-medium">Portas</th>
                <th className="py-3 pr-4 font-medium">Ocupação</th>
              </tr>
            </thead>
            <tbody>
              {patchPanels.map((pp) => {
                const percentual = calcularPercentual(pp.portasUsadas, pp.portasTotal);

                return (
                  <tr key={pp.id} className="border-b last:border-0 hover:bg-muted/40">
                    <td className="py-3 pr-4">
                      <span className="font-medium text-blue-600">{pp.id}</span>
                    </td>
                    <td className="py-3 pr-4">{pp.rack}</td>
                    <td className="py-3 pr-4">{pp.local}</td>
                    <td className="py-3 pr-4">
                      {pp.portasUsadas}/{pp.portasTotal}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex w-48 items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${corDaBarra(percentual)}`}
                            style={{ width: `${percentual}%` }}
                          />
                        </div>
                        <span className="w-9 text-right text-xs text-muted-foreground">
                          {percentual}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

export default PatchPanelTable;