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
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// Dados fictícios - trocar pelos dados reais quando o backend estiver pronto
const data = [
  { bloco: "Bloco A", usadas: 38, livres: 10 },
  { bloco: "Bloco B", usadas: 40, livres: 28 },
  { bloco: "Bloco C", usadas: 27, livres: 26 },
];

function ChartOcupacaoPortas() {
  return (
    <Card className="p-6">
      <CardHeader className="p-0 mb-4">
        <CardTitle>Ocupação de portas por bloco</CardTitle>
        <CardDescription>Portas usadas x livres nos patch panels</CardDescription>
      </CardHeader>

      <CardContent className="p-0 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="bloco" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ borderRadius: 8, border: "1px solid #e5e7eb" }}
            />
            <Bar dataKey="usadas" name="Usadas" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
            <Bar dataKey="livres" name="Livres" fill="#38bdf8" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export default ChartOcupacaoPortas;