import { useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { useInventario } from "./useinventario";
import StatusBadge from "./statusbadge";
import CategoriaBadge from "./categoriabadge";
import EstadoVazio from "./estadovazio";
import { useEquipamentos } from "./equipamentoscontexto";
import { DetalhePontoSelecionado } from "./detalhesinfraestrutura";

function PontosDeRedeTable() {
  const { linhasDePontos } = useInventario();
  const { pontos } = useEquipamentos();
  const [pontoSelecionadoId, setPontoSelecionadoId] = useState<string | null>(null);
  const pontoSelecionado = pontos.find((item) => item.id === pontoSelecionadoId);

  return (
    <Card className="p-6 m-5">
      <CardHeader className="p-0 mb-4">
        <CardTitle>Todos os pontos</CardTitle>
        <CardDescription>
          {linhasDePontos.length} {linhasDePontos.length === 1 ? "registro" : "registros"}
        </CardDescription>
      </CardHeader>

      <CardContent className="p-0 overflow-x-auto">
        {linhasDePontos.length === 0 ? (
          <EstadoVazio mensagem="Nenhum ponto de rede cadastrado." aba="rede" />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground uppercase border-b">
                <th className="py-3 pr-4 font-medium">ID</th>
                <th className="py-3 pr-4 font-medium">Localização</th>
                <th className="py-3 pr-4 font-medium">Patch Panel</th>
                <th className="py-3 pr-4 font-medium">Porta PP</th>
                <th className="py-3 pr-4 font-medium">Switch</th>
                <th className="py-3 pr-4 font-medium">Porta SW</th>
                <th className="py-3 pr-4 font-medium">Categoria</th>
                <th className="py-3 pr-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {linhasDePontos.map((ponto) => (
                <tr key={ponto.id} className={`border-b last:border-0 hover:bg-muted/40 ${!ponto.ativo ? "bg-muted/40 text-muted-foreground" : ""}`}>
                  <td className="py-3 pr-4">
                    <button
                      type="button"
                      className={`font-medium hover:underline ${ponto.ativo ? "text-blue-600" : "text-muted-foreground"}`}
                      aria-expanded={pontoSelecionadoId === ponto.id}
                      onClick={() => setPontoSelecionadoId((id) => id === ponto.id ? null : ponto.id)}
                    >
                      {ponto.id}{!ponto.ativo && <span className="ml-2 text-xs font-normal">· Inativo</span>}
                    </button>
                  </td>
                  <td className="py-3 pr-4">{ponto.local}</td>
                  <td className="py-3 pr-4">{ponto.patchPanel}</td>
                  <td className="py-3 pr-4">{ponto.portaPP ?? "—"}</td>
                  <td className="py-3 pr-4">{ponto.switchNome}</td>
                  <td className="py-3 pr-4">{ponto.portaSW ?? "—"}</td>
                  <td className="py-3 pr-4">
                    <CategoriaBadge categoria={ponto.categoria} />
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={ponto.ativo ? ponto.status : "Inativo"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {pontoSelecionado && <DetalhePontoSelecionado ponto={pontoSelecionado} aoFechar={() => setPontoSelecionadoId(null)} />}
      </CardContent>
    </Card>
  );
}

export default PontosDeRedeTable;