import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import BotaoAdicionar from "../components/botaoadicionar";
import { testesAdmin, formatarData } from "../components/testesadmindata";
import ResultadoBadge from "../components/resultadobadge";
import { useAuth } from "../components/useauth";

function Qualidade() {
  const { usuario } = useAuth();
  const podeEditar = usuario?.cargo === "administrador" || usuario?.cargo === "gerente";
  return (
    <Card className="p-6">
      <CardHeader className="p-0 mb-4 flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle>Testes de Certificação</CardTitle>
          <CardDescription>
            {testesAdmin.length} laudos registrados
          </CardDescription>
        </div>
        {podeEditar && <BotaoAdicionar to="/configuracoes/adicionar-teste" label="Adicionar teste" />}
      </CardHeader>

      <CardContent className="p-0 overflow-x-auto">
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
            {testesAdmin.map((teste) => (
              <tr key={teste.id} className="border-b last:border-0 hover:bg-muted/40">
                <td className="py-3 pr-4 font-medium text-blue-600">{teste.id}</td>
                <td className="py-3 pr-4">{teste.pontoId}</td>
                <td className="py-3 pr-4">{teste.norma}</td>
                <td className="py-3 pr-4">{teste.next.toFixed(1)} dB</td>
                <td className="py-3 pr-4">{teste.atenuacao.toFixed(1)} dB</td>
                <td className="py-3 pr-4">{formatarData(teste.data)}</td>
                <td className="py-3 pr-4">{teste.tecnico}</td>
                <td className="py-3 pr-4">
                  <ResultadoBadge resultado={teste.resultado} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

export default Qualidade;