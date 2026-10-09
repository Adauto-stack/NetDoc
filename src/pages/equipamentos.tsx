import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import BotaoAdicionar from "../components/botaoadicionar";
import { switchesAdmin } from "../components/switchesadmindata";
import { patchPanelsAdmin } from "../components/patchpanelsadmindata";
import { nomeDoLocal } from "../components/localutils";
import SwitchStatusBadge from "../components/switchstatusbadge";
import CategoriaBadge from "../components/categoriabadge";

function Equipamentos() {
  return (
    <div className="space-y-6">
      {/* Switches */}
      <Card className="p-6">
        <CardHeader className="p-0 mb-4 flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Switches</CardTitle>
            <CardDescription>Equipamentos de comutação cadastrados</CardDescription>
          </div>
          <BotaoAdicionar to="/configuracoes/adicionar-switch" label="Adicionar switch" />
        </CardHeader>

        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground uppercase border-b">
                <th className="py-3 pr-4 font-medium">Switch</th>
                <th className="py-3 pr-4 font-medium">Modelo</th>
                <th className="py-3 pr-4 font-medium">Rack</th>
                <th className="py-3 pr-4 font-medium">Local</th>
                <th className="py-3 pr-4 font-medium">IP</th>
                <th className="py-3 pr-4 font-medium">Uplink</th>
                <th className="py-3 pr-4 font-medium">Portas</th>
                <th className="py-3 pr-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {switchesAdmin.map((sw) => (
                <tr key={sw.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="py-3 pr-4 font-medium text-blue-600">{sw.nome}</td>
                  <td className="py-3 pr-4">{sw.modelo}</td>
                  <td className="py-3 pr-4">{sw.rackId}</td>
                  <td className="py-3 pr-4">{nomeDoLocal(sw.localId)}</td>
                  <td className="py-3 pr-4">{sw.ip}</td>
                  <td className="py-3 pr-4">{sw.uplink}</td>
                  <td className="py-3 pr-4">{sw.portasTotal}</td>
                  <td className="py-3 pr-4">
                    <SwitchStatusBadge status={sw.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Patch Panels */}
      <Card className="p-6">
        <CardHeader className="p-0 mb-4 flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Patch Panels</CardTitle>
            <CardDescription>Patch panels instalados nos racks</CardDescription>
          </div>
          <BotaoAdicionar to="/configuracoes/adicionar-patch-panel" label="Adicionar patch panel" />
        </CardHeader>

        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground uppercase border-b">
                <th className="py-3 pr-4 font-medium">Patch Panel</th>
                <th className="py-3 pr-4 font-medium">Rack</th>
                <th className="py-3 pr-4 font-medium">Local</th>
                <th className="py-3 pr-4 font-medium">Portas</th>
                <th className="py-3 pr-4 font-medium">Categoria</th>
              </tr>
            </thead>
            <tbody>
              {patchPanelsAdmin.map((pp) => (
                <tr key={pp.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="py-3 pr-4 font-medium text-blue-600">{pp.nome}</td>
                  <td className="py-3 pr-4">{pp.rackId}</td>
                  <td className="py-3 pr-4">{nomeDoLocal(pp.localId)}</td>
                  <td className="py-3 pr-4">{pp.portasTotal}</td>
                  <td className="py-3 pr-4">
                    <CategoriaBadge categoria={pp.categoria} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

export default Equipamentos;