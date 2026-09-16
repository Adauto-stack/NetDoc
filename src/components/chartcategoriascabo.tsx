import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Pie, PieChart, Cell, ResponsiveContainer, Tooltip } from "recharts";

// Dados fictícios - trocar pelos dados reais quando o backend estiver pronto
const data = [
  { categoria: "Cat6", lances: 78, color: "#1d4ed8" },
  { categoria: "Cat6A", lances: 41, color: "#38bdf8" },
  { categoria: "Cat5e", lances: 23, color: "#f59e0b" },
];

function ChartCategoriasCabo() {
  return (
    <Card className="p-6">
      <CardHeader className="p-0 mb-4">
        <CardTitle>Categorias de cabo</CardTitle>
        <CardDescription>Distribuição dos lances instalados</CardDescription>
      </CardHeader>

      <CardContent className="p-0 flex items-center gap-8 h-72">
        <div className="w-1/2 h-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="lances"
                nameKey="categoria"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={2}
              >
                {data.map((entry) => (
                  <Cell key={entry.categoria} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ borderRadius: 8, border: "1px solid #e5e7eb" }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <ul className="space-y-3 text-sm">
          {data.map((item) => (
            <li key={item.categoria} className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="font-medium">{item.categoria}</span>
              <span className="text-muted-foreground">{item.lances} lances</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export default ChartCategoriasCabo;