import { useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import BotaoAdicionar from "../components/botaoadicionar";
import AcoesDaLinha from "../components/acoesdalinha";
import BannerErro from "../components/bannererro";
import SwitchStatusBadge from "../components/switchstatusbadge";
import CategoriaBadge from "../components/categoriabadge";
import { useEquipamentos } from "../components/equipamentoscontexto";
import { useAuth } from "../components/useauth";
import {
  pontosPorPortaDoPatchPanel,
  pontosPorPortaDoSwitch,
} from "../components/equipamentoshelpers";
import { DetalheEquipamentoSelecionado } from "../components/detalhesinfraestrutura";

function Equipamentos() {
  const { usuario } = useAuth();
  const podeEditar = usuario?.cargo === "administrador" || usuario?.cargo === "gerente";
  const { switches, patchPanels, pontos, racks, locais, excluirSwitch, excluirPatchPanel, carregando, erroCarregamento } = useEquipamentos();
  const [erro, setErro] = useState<string | null>(null);
  const [equipamentoSelecionado, setEquipamentoSelecionado] = useState<{ tipo: "switch" | "patch"; id: string } | null>(null);

  async function remover(descricao: string, executar: () => Promise<{ ok: boolean; erros?: { geral?: string } }>) {
    if (!window.confirm(`Excluir ${descricao}? Esta ação não pode ser desfeita.`)) return;

    const resultado = await executar();
    setErro(resultado.ok ? null : resultado.erros?.geral ?? "Não foi possível excluir.");
  }

  return (
    <div className="space-y-6">
      <BannerErro texto={erro} aoFechar={() => setErro(null)} />
      {erroCarregamento && <p role="alert" className="text-sm text-red-600">{erroCarregamento}</p>}
      {carregando && <p role="status" className="text-sm text-muted-foreground">Carregando equipamentos...</p>}

      {/* Switches */}
      <Card className="p-6">
        <CardHeader className="p-0 mb-4 flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Switches</CardTitle>
            <CardDescription>{switches.length} equipamentos cadastrados</CardDescription>
          </div>
          {podeEditar && <BotaoAdicionar to="/configuracoes/adicionar-switch" label="Adicionar switch" />}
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
                {podeEditar && <th className="py-3 font-medium" />}
              </tr>
            </thead>
            <tbody>
              {switches.map((sw) => (
                <tr key={sw.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="py-3 pr-4">
                    <button
                      type="button"
                      className="font-medium text-blue-600 hover:underline"
                      aria-expanded={equipamentoSelecionado?.tipo === "switch" && equipamentoSelecionado.id === sw.id}
                      onClick={() => setEquipamentoSelecionado((atual) =>
                        atual?.tipo === "switch" && atual.id === sw.id ? null : { tipo: "switch", id: sw.id },
                      )}
                    >
                      {sw.nome}
                    </button>
                  </td>
                  <td className="py-3 pr-4">{sw.modelo}</td>
                  <td className="py-3 pr-4">{racks.find((rack) => rack.id === sw.rackId)?.nome ?? "Não informado"}</td>
                  <td className="py-3 pr-4">{locais.find((local) => local.id === racks.find((rack) => rack.id === sw.rackId)?.localId)?.nome ?? "Não Atribuído"}</td>
                  <td className="py-3 pr-4">{sw.ip}</td>
                  <td className="py-3 pr-4">{sw.uplink}</td>
                  <td className="py-3 pr-4">
                    {pontosPorPortaDoSwitch(pontos, sw.id).size} / {sw.portasTotal}
                  </td>
                  <td className="py-3 pr-4">
                    <SwitchStatusBadge status={sw.status} />
                  </td>
                  {podeEditar && <td className="py-3">
                    <AcoesDaLinha
                      nome={sw.nome}
                      editarPara={`/configuracoes/editar-switch/${sw.id}`}
                      aoExcluir={() => void remover(`o switch ${sw.nome}`, () => excluirSwitch(sw.id))}
                    />
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
          {equipamentoSelecionado?.tipo === "switch" && (
            <DetalheEquipamentoSelecionado
              tipo="switch"
              equipamentoId={equipamentoSelecionado.id}
              aoFechar={() => setEquipamentoSelecionado(null)}
            />
          )}
        </CardContent>
      </Card>

      {/* Patch Panels */}
      <Card className="p-6">
        <CardHeader className="p-0 mb-4 flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Patch Panels</CardTitle>
            <CardDescription>{patchPanels.length} equipamentos cadastrados</CardDescription>
          </div>
          {podeEditar && <BotaoAdicionar to="/configuracoes/adicionar-patch-panel" label="Adicionar patch panel" />}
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
                {podeEditar && <th className="py-3 font-medium" />}
              </tr>
            </thead>
            <tbody>
              {patchPanels.map((pp) => (
                <tr key={pp.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="py-3 pr-4">
                    <button
                      type="button"
                      className="font-medium text-blue-600 hover:underline"
                      aria-expanded={equipamentoSelecionado?.tipo === "patch" && equipamentoSelecionado.id === pp.id}
                      onClick={() => setEquipamentoSelecionado((atual) =>
                        atual?.tipo === "patch" && atual.id === pp.id ? null : { tipo: "patch", id: pp.id },
                      )}
                    >
                      {pp.nome}
                    </button>
                  </td>
                  <td className="py-3 pr-4">{racks.find((rack) => rack.id === pp.rackId)?.nome ?? "Não informado"}</td>
                  <td className="py-3 pr-4">{locais.find((local) => local.id === racks.find((rack) => rack.id === pp.rackId)?.localId)?.nome ?? "Não Atribuído"}</td>
                  <td className="py-3 pr-4">
                    {pontosPorPortaDoPatchPanel(pontos, pp.id).size} / {pp.portasTotal}
                  </td>
                  <td className="py-3 pr-4">
                    <CategoriaBadge categoria={pp.categoria} />
                  </td>
                  {podeEditar && <td className="py-3">
                    <AcoesDaLinha
                      nome={pp.nome}
                      editarPara={`/configuracoes/editar-patch-panel/${pp.id}`}
                      aoExcluir={() => void remover(`o patch panel ${pp.nome}`, () => excluirPatchPanel(pp.id))}
                    />
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
          {equipamentoSelecionado?.tipo === "patch" && (
            <DetalheEquipamentoSelecionado
              tipo="patch"
              equipamentoId={equipamentoSelecionado.id}
              aoFechar={() => setEquipamentoSelecionado(null)}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default Equipamentos;