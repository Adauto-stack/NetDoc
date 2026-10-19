import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useInventario } from "./useinventario";
import EstadoVazio from "./estadovazio";

function ChartCategoriasCabo() {
  const { categoriasDeCabo } = useInventario();

  return (
    <Card className="p-6">
      <CardHeader className="p-0 mb-4">
        <CardTitle>Categorias de cabo</CardTitle>
        <CardDescription>Distribuição dos pontos de rede por categoria</CardDescription>
      </CardHeader>

      <CardContent className="p-0 flex items-center gap-8 h-72">
        {categoriasDeCabo.length === 0 ? (
          <div className="w-full">
            <EstadoVazio mensagem="Nenhum ponto de rede cadastrado." aba="rede" />
          </div>
        ) : (
          <>
            <div className="w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoriasDeCabo}
                    dataKey="pontos"
                    nameKey="categoria"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                  >
                    {categoriasDeCabo.map((item) => (
                      <Cell key={item.categoria} fill={item.cor} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{
                  borderRadius: 8,
                  border: "1px solid var(--border)",
                  backgroundColor: "var(--card)",
                  color: "var(--foreground)",
                }} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <ul className="space-y-3 text-sm">
              {categoriasDeCabo.map((item) => (
                <li key={item.categoria} className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.cor }} />
                  <span className="font-medium">{item.categoria}</span>
                  <span className="text-muted-foreground">
                    {item.pontos} {item.pontos === 1 ? "ponto" : "pontos"}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default ChartCategoriasCabo;