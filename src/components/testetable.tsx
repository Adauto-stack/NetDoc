import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { useInventario } from "./useinventario";
import ResultadoBadge from "./resultadobadge";
import EstadoVazio from "./estadovazio";

function TesteTable() {
  const { laudos } = useInventario();

  return (
    <Card className="p-6 m-5">
      <CardHeader className="p-0 mb-4">
        <CardTitle>Últimos laudos</CardTitle>
        <CardDescription>Resultados por ponto de rede, do mais recente para o mais antigo</CardDescription>
      </CardHeader>

      <CardContent className="p-0 overflow-x-auto">
        {laudos.length === 0 ? (
          <EstadoVazio mensagem="Nenhum laudo registrado." aba="qualidade" />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground uppercase border-b">
                <th className="py-3 pr-4 font-medium">Laudo</th>
                <th className="py-3 pr-4 font-medium">Ponto</th>
                <th className="py-3 pr-4 font-medium">Norma</th>
                <th className="py-3 pr-4 font-medium">Next</th>
                <th className="py-3 pr-4 font-medium">Atenuação</th>
                <th className="py-3 pr-4 font-medium">Data</th>
                <th className="py-3 pr-4 font-medium">Técnico</th>
                <th className="py-3 pr-4 font-medium">Resultado</th>
              </tr>
            </thead>
            <tbody>
              {laudos.map((laudo) => (
                <tr key={laudo.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="py-3 pr-4">
                    <span className="text-blue-600 font-medium">{laudo.id}</span>
                  </td>
                  <td className="py-3 pr-4">{laudo.ponto}</td>
                  <td className="py-3 pr-4">{laudo.norma}</td>
                  <td className="py-3 pr-4">{laudo.next}</td>
                  <td className="py-3 pr-4">{laudo.atenuacao}</td>
                  <td className="py-3 pr-4">{laudo.data}</td>
                  <td className="py-3 pr-4">{laudo.tecnico}</td>
                  <td className="py-3 pr-4">
                    <ResultadoBadge resultado={laudo.resultado} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}

export default TesteTable;