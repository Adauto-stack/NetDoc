import { useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import BotaoAdicionar from "../components/botaoadicionar";
import AcoesDaLinha from "@/components/acoesdalinha";
import SwitchStatusBadge from "../components/switchstatusbadge";
import CategoriaBadge from "../components/categoriabadge";
import { useEquipamentos } from "../components/equipamentoscontexto";
import {
  localDoRack,
  pontosPorPortaDoPatchPanel,
  pontosPorPortaDoSwitch,
} from "../components/equipamentoshelpers";
import type { Resultado } from "../components/equipamentosregra";

function Equipamentos() {
  const { switches, patchPanels, excluirSwitch, excluirPatchPanel } = useEquipamentos();
  const [erro, setErro] = useState<string | null>(null);

  function remover(descricao: string, executar: () => Resultado) {
    if (!window.confirm(`Excluir ${descricao}? Esta ação não pode ser desfeita.`)) return;

    const resultado = executar();
    setErro(resultado.ok ? null : resultado.erros.geral ?? "Não foi possível excluir.");
  }

  return (
    <div className="space-y-6">
      {erro && (
        <div
          role="alert"
          className="flex items-start justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{erro}</span>
          <button type="button" onClick={() => setErro(null)} className="shrink-0 font-medium underline">
            Fechar
          </button>
        </div>
      )}

      {/* Switches */}
      <Card className="p-6">
        <CardHeader className="p-0 mb-4 flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Switches</CardTitle>
            <CardDescription>{switches.length} equipamentos cadastrados</CardDescription>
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
                <th className="py-3 pr-4 font-medium">Portas documentadas</th>
                <th className="py-3 pr-4 font-medium">Status</th>
                <th className="py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {switches.map((sw) => (
                <tr key={sw.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="py-3 pr-4 font-medium text-blue-600">{sw.nome}</td>
                  <td className="py-3 pr-4">{sw.modelo}</td>
                  <td className="py-3 pr-4">{sw.rackId}</td>
                  <td className="py-3 pr-4">{localDoRack(sw.rackId)}</td>
                  <td className="py-3 pr-4">{sw.ip}</td>
                  <td className="py-3 pr-4">{sw.uplink}</td>
                  <td className="py-3 pr-4">
                    {pontosPorPortaDoSwitch(sw.id).size} / {sw.portasTotal}
                  </td>
                  <td className="py-3 pr-4">
                    <SwitchStatusBadge status={sw.status} />
                  </td>
                  <td className="py-3">
                    <AcoesDaLinha
                      nome={sw.nome}
                      editarPara={`/configuracoes/editar-switch/${sw.id}`}
                      aoExcluir={() => remover(`o switch ${sw.nome}`, () => excluirSwitch(sw.id))}
                    />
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
            <CardDescription>{patchPanels.length} equipamentos cadastrados</CardDescription>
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
                <th className="py-3 pr-4 font-medium">Portas documentadas</th>
                <th className="py-3 pr-4 font-medium">Categoria</th>
                <th className="py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {patchPanels.map((pp) => (
                <tr key={pp.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="py-3 pr-4 font-medium text-blue-600">{pp.nome}</td>
                  <td className="py-3 pr-4">{pp.rackId}</td>
                  <td className="py-3 pr-4">{localDoRack(pp.rackId)}</td>
                  <td className="py-3 pr-4">
                    {pontosPorPortaDoPatchPanel(pp.id).size} / {pp.portasTotal}
                  </td>
                  <td className="py-3 pr-4">
                    <CategoriaBadge categoria={pp.categoria} />
                  </td>
                  <td className="py-3">
                    <AcoesDaLinha
                      nome={pp.nome}
                      editarPara={`/configuracoes/editar-patch-panel/${pp.id}`}
                      aoExcluir={() => remover(`o patch panel ${pp.nome}`, () => excluirPatchPanel(pp.id))}
                    />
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