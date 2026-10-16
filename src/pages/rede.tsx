import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import BotaoAdicionar from "../components/botaoadicionar";
import { pontosAdmin } from "../components/pontosadmindata";
import { nomeDoLocal } from "../components/localutils";
import { useEquipamentos } from "../components/equipamentoscontexto";
import StatusBadge from "../components/statusbadge";
import CategoriaBadge from "../components/categoriabadge";

function Rede() {
  const { switches, patchPanels } = useEquipamentos();

  // Os pontos guardam o id do equipamento; o nome exibido vem do cadastro atual
  const nomePatchPanel = (id: string) => patchPanels.find((p) => p.id === id)?.nome ?? id;
  const nomeSwitch = (id: string) => switches.find((s) => s.id === id)?.nome ?? id;

  return (
    <Card className="p-6">
      <CardHeader className="p-0 mb-4 flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle>Pontos de Rede</CardTitle>
          <CardDescription>{pontosAdmin.length} pontos cadastrados</CardDescription>
        </div>
        <BotaoAdicionar to="/configuracoes/adicionar-ponto" label="Adicionar ponto" />
      </CardHeader>

      <CardContent className="p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground uppercase border-b">
              <th className="py-3 pr-4 font-medium">ID</th>
              <th className="py-3 pr-4 font-medium">Local</th>
              <th className="py-3 pr-4 font-medium">Patch Panel</th>
              <th className="py-3 pr-4 font-medium">Porta PP</th>
              <th className="py-3 pr-4 font-medium">Switch</th>
              <th className="py-3 pr-4 font-medium">Porta SW</th>
              <th className="py-3 pr-4 font-medium">Categoria</th>
              <th className="py-3 pr-4 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {pontosAdmin.map((ponto) => (
              <tr key={ponto.id} className="border-b last:border-0 hover:bg-muted/40">
                <td className="py-3 pr-4 font-medium text-blue-600">{ponto.id}</td>
                <td className="py-3 pr-4">{nomeDoLocal(ponto.localId)}</td>
                <td className="py-3 pr-4">{nomePatchPanel(ponto.patchPanelId)}</td>
                <td className="py-3 pr-4">{ponto.portaPP}</td>
                <td className="py-3 pr-4">{nomeSwitch(ponto.switchId)}</td>
                <td className="py-3 pr-4">{ponto.portaSW}</td>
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
      </CardContent>
    </Card>
  );
}

export default Rede;