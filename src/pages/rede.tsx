import { useState } from "react";
import { Cable, Network } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList } from "@/components/ui/tabs";
import BotaoAdicionar from "../components/botaoadicionar";
import AbaConfiguracao from "../components/abaconfiguracao";
import Cabeamento from "../components/cabeamentoview";
import AcoesDaLinha from "../components/acoesdalinha";
import BannerErro from "@/components/bannererro";
import { useEquipamentos } from "../components/equipamentoscontexto";
import type { PontoAdmin } from "../components/pontosadmindata";
import StatusBadge from "../components/statusbadge";
import CategoriaBadge from "../components/categoriabadge";
import { useAuth } from "../components/useauth";
import { DetalhePontoSelecionado } from "../components/detalhesinfraestrutura";

function Rede() {
  const { usuario } = useAuth();
  const podeEditar = usuario?.cargo === "administrador" || usuario?.cargo === "gerente";
  const { pontos, switches, patchPanels, locais, excluirPonto, carregando, erroCarregamento } = useEquipamentos();
  const [erro, setErro] = useState<string | null>(null);
  const [pontoSelecionadoId, setPontoSelecionadoId] = useState<string | null>(null);
  const pontoSelecionado = pontos.find((ponto) => ponto.id === pontoSelecionadoId);

  // Os pontos guardam o id do equipamento; o nome exibido vem do cadastro atual
  const nomePatchPanel = (id: string) => patchPanels.find((p) => p.id === id)?.nome ?? id;
  const nomeSwitch = (id: string) => switches.find((s) => s.id === id)?.nome ?? id;

  async function remover(ponto: PontoAdmin) {
    if (!window.confirm(`Excluir o ponto ${ponto.id}? Esta ação não pode ser desfeita.`)) return;

    const resultado = await excluirPonto(ponto.id);
    setErro(resultado.ok ? null : resultado.erros.geral ?? "Não foi possível excluir.");
  }

  return (
    <Tabs defaultValue="pontos" className="space-y-5">
      <TabsList className="h-auto w-full justify-start gap-6 rounded-none border-b bg-transparent p-0">
        <AbaConfiguracao value="pontos" label="Pontos de Rede" icon={Network} />
        <AbaConfiguracao value="cabeamento" label="Cabeamento" icon={Cable} />
      </TabsList>

      <TabsContent value="pontos" className="mt-5">
        <div className="space-y-6">
          <BannerErro texto={erro} aoFechar={() => setErro(null)} />
          {erroCarregamento && <p role="alert" className="text-sm text-red-600">{erroCarregamento}</p>}
          {carregando && <p role="status" className="text-sm text-muted-foreground">Carregando pontos de rede...</p>}

          <Card className="p-6">
            <CardHeader className="p-0 mb-4 flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Pontos de Rede</CardTitle>
                <CardDescription>{pontos.length} pontos cadastrados</CardDescription>
              </div>
              {podeEditar && <BotaoAdicionar to="/configuracoes/adicionar-ponto" label="Adicionar ponto" />}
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
                    {podeEditar && <th className="py-3 font-medium" />}
                  </tr>
                </thead>
                <tbody>
                  {pontos.map((ponto) => (
                    <tr key={ponto.id} className="border-b last:border-0 hover:bg-muted/40">
                      <td className="py-3 pr-4">
                        <button
                          type="button"
                          className="font-medium text-blue-600 hover:underline"
                          aria-expanded={pontoSelecionadoId === ponto.id}
                          onClick={() => setPontoSelecionadoId((id) => id === ponto.id ? null : ponto.id)}
                        >
                          {ponto.id}
                        </button>
                      </td>
                      <td className="py-3 pr-4">{locais.find((local) => local.id === ponto.localId)?.nome ?? "Não Atribuído"}</td>
                      <td className="py-3 pr-4">{ponto.patchPanelId ? nomePatchPanel(ponto.patchPanelId) : "Não associado"}</td>
                      <td className="py-3 pr-4">{ponto.portaPP ?? "—"}</td>
                      <td className="py-3 pr-4">{ponto.switchId ? nomeSwitch(ponto.switchId) : "Não associado"}</td>
                      <td className="py-3 pr-4">{ponto.portaSW ?? "—"}</td>
                      <td className="py-3 pr-4"><CategoriaBadge categoria={ponto.categoria} /></td>
                      <td className="py-3 pr-4"><StatusBadge status={ponto.status} /></td>
                      {podeEditar && <td className="py-3">
                        <AcoesDaLinha
                          nome={ponto.id}
                          editarPara={`/configuracoes/editar-ponto/${encodeURIComponent(ponto.id)}`}
                          aoExcluir={() => void remover(ponto)}
                        />
                      </td>}
                    </tr>
                  ))}
                </tbody>
              </table>
              {pontoSelecionado && <DetalhePontoSelecionado ponto={pontoSelecionado} aoFechar={() => setPontoSelecionadoId(null)} />}
            </CardContent>
          </Card>
        </div>
      </TabsContent>

      <TabsContent value="cabeamento" className="mt-5">
        <Cabeamento />
      </TabsContent>
    </Tabs>
  );
}

export default Rede;