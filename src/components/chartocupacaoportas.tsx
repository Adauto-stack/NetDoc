import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useInventario } from "./useinventario";
import EstadoVazio from "./estadovazio";

function ChartOcupacaoPortas() {
  const { ocupacaoPorBloco } = useInventario();

  return (
    <Card className="p-6">
      <CardHeader className="p-0 mb-4">
        <CardTitle>Ocupação de portas por bloco</CardTitle>
        <CardDescription>Portas dos patch panels com ponto documentado x sem associação registrada</CardDescription>
      </CardHeader>

      <CardContent className="p-0 h-72">
        {ocupacaoPorBloco.length === 0 ? (
          <EstadoVazio mensagem="Nenhum patch panel cadastrado." aba="equipamentos" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={ocupacaoPorBloco} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="bloco" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{
                  borderRadius: 8,
                  border: "1px solid var(--border)",
                  backgroundColor: "var(--card)",
                  color: "var(--foreground)",
                }} />
              <Legend />
              <Bar dataKey="usadas" name="Com ponto documentado" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="livres" name="Sem associação registrada" fill="#38bdf8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

export default ChartOcupacaoPortas;