import { Link } from "react-router-dom";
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

const LIMITE_DE_LINHAS = 15;

function TabelaInventario() {
  const { linhasDePontos } = useInventario();
  const exibidas = linhasDePontos.slice(0, LIMITE_DE_LINHAS);

  return (
    <Card className="p-6 m-5">
      <CardHeader className="p-0 mb-4">
        <CardTitle>Inventário de pontos de rede</CardTitle>
        <CardDescription>Mapeamento ponto → patch panel → switch</CardDescription>
      </CardHeader>

      <CardContent className="p-0 overflow-x-auto">
        {linhasDePontos.length === 0 ? (
          <EstadoVazio mensagem="Nenhum ponto de rede cadastrado." aba="rede" />
        ) : (
          <>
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
                {exibidas.map((ponto) => (
                  <tr key={ponto.id} className="border-b last:border-0 hover:bg-muted/40">
                    <td className="py-3 pr-4 font-medium text-blue-600">{ponto.id}</td>
                    <td className="py-3 pr-4">{ponto.local}</td>
                    <td className="py-3 pr-4">{ponto.patchPanel}</td>
                    <td className="py-3 pr-4">{ponto.portaPP ?? "—"}</td>
                    <td className="py-3 pr-4">{ponto.switchNome}</td>
                    <td className="py-3 pr-4">{ponto.portaSW ?? "—"}</td>
                    <td className="py-3 pr-4">
                      <CategoriaBadge categoria={ponto.categoria} />
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={ponto.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {linhasDePontos.length > LIMITE_DE_LINHAS && (
              <div className="pt-4 text-sm">
                <Link to="/pontos-de-rede" className="text-blue-600 underline">
                  Ver todos os {linhasDePontos.length} pontos
                </Link>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default TabelaInventario;