import { useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { useInventario } from "./useinventario";
import { calcularPercentual, corDaBarra } from "./switchutils";
import SwitchStatusBadge from "./switchstatusbadge";
import EstadoVazio from "./estadovazio";
import { DetalheEquipamentoSelecionado } from "./detalhesinfraestrutura";

function SwitchTable() {
  const { switches } = useInventario();
  const [switchSelecionadoId, setSwitchSelecionadoId] = useState<string | null>(null);

  return (
    <Card className="p-6 m-5">
      <CardHeader className="p-0 mb-4">
        <CardTitle>Equipamentos ativos</CardTitle>
        <CardDescription>Ocupação = portas com ponto de rede documentado</CardDescription>
      </CardHeader>

      <CardContent className="p-0 overflow-x-auto">
        {switches.length === 0 ? (
          <EstadoVazio mensagem="Nenhum switch cadastrado." aba="equipamentos" />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground uppercase border-b">
                <th className="py-3 pr-4 font-medium">Switch</th>
                <th className="py-3 pr-4 font-medium">Modelo</th>
                <th className="py-3 pr-4 font-medium">Rack</th>
                <th className="py-3 pr-4 font-medium">IP</th>
                <th className="py-3 pr-4 font-medium">Uplink</th>
                <th className="py-3 pr-4 font-medium">Portas</th>
                <th className="py-3 pr-4 font-medium">Ocupação</th>
                <th className="py-3 pr-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {switches.map((sw) => {
                const percentual = calcularPercentual(sw.portasUsadas, sw.portasTotal);

                return (
                  <tr key={sw.id} className={`border-b last:border-0 hover:bg-muted/40 ${!sw.ativo ? "bg-muted/40 text-muted-foreground" : ""}`}>
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        className={`font-medium hover:underline ${sw.ativo ? "text-blue-600" : "text-muted-foreground"}`}
                        aria-expanded={switchSelecionadoId === sw.id}
                        onClick={() => setSwitchSelecionadoId((id) => id === sw.id ? null : sw.id)}
                      >
                        {sw.nome}{!sw.ativo && <span className="ml-2 text-xs font-normal">· Inativo</span>}
                      </button>
                    </td>
                    <td className="py-3 pr-4">{sw.modelo}</td>
                    <td className="py-3 pr-4">{sw.rack}</td>
                    <td className="py-3 pr-4">{sw.ip}</td>
                    <td className="py-3 pr-4">{sw.uplink}</td>
                    <td className="py-3 pr-4">
                      {sw.portasUsadas}/{sw.portasTotal}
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
                    <td className="py-3 pr-4">
                      {sw.ativo ? <SwitchStatusBadge status={sw.status} /> : <span className="text-xs text-muted-foreground">Inativo</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {switchSelecionadoId && (
          <DetalheEquipamentoSelecionado
            tipo="switch"
            equipamentoId={switchSelecionadoId}
            aoFechar={() => setSwitchSelecionadoId(null)}
          />
        )}
      </CardContent>
    </Card>
  );
}

export default SwitchTable;