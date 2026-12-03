import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { useInventario } from "./useinventario";
import { calcularPercentual, corDaBarra } from "./patchpanelutils";

function PatchPanelTable({
  equipamentoSelecionadoId,
  aoSelecionar,
}: {
  equipamentoSelecionadoId: string | null;
  aoSelecionar: (id: string) => void;
}) {
  const { patchPanels } = useInventario();

  if (patchPanels.length === 0) return null;

  return (
    <Card className="p-6 m-5">
      <CardHeader className="p-0 mb-4">
        <CardTitle>Resumo geral</CardTitle>
        <CardDescription>Portas com ponto de rede documentado</CardDescription>
      </CardHeader>

      <CardContent className="p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground uppercase border-b">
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
                <tr key={pp.id} className={`border-b last:border-0 hover:bg-muted/40 ${!pp.ativo ? "bg-muted/40 text-muted-foreground" : ""}`}>
                  <td className="py-3 pr-4">
                    <button
                      type="button"
                      className={`font-medium hover:underline ${pp.ativo ? "text-blue-600" : "text-muted-foreground"}`}
                      aria-expanded={equipamentoSelecionadoId === pp.id}
                      onClick={() => aoSelecionar(pp.id)}
                    >
                      {pp.nome}{!pp.ativo && <span className="ml-2 text-xs font-normal">· Inativo</span>}
                    </button>
                  </td>
                  <td className="py-3 pr-4">{pp.rack}</td>
                  <td className="py-3 pr-4">{pp.local}</td>
                  <td className="py-3 pr-4">
                    {pp.portasUsadas}/{pp.portasTotal}
                  </td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2 w-48">
                      <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${corDaBarra(percentual)}`}
                          style={{ width: `${percentual}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground w-9 text-right">
                        {percentual}%
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

export default PatchPanelTable;