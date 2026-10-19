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
import BannerErro from "@/components/bannererro";
import { nomeDoLocal } from "../components/localutils";
import { useEquipamentos } from "../components/equipamentoscontexto";
import type { PontoAdmin } from "../components/pontosadmindata";
import StatusBadge from "../components/statusbadge";
import CategoriaBadge from "../components/categoriabadge";

function Rede() {
  const { pontos, switches, patchPanels, excluirPonto } = useEquipamentos();
  const [erro, setErro] = useState<string | null>(null);

  // Os pontos guardam o id do equipamento; o nome exibido vem do cadastro atual
  const nomePatchPanel = (id: string) => patchPanels.find((p) => p.id === id)?.nome ?? id;
  const nomeSwitch = (id: string) => switches.find((s) => s.id === id)?.nome ?? id;

  function remover(ponto: PontoAdmin) {
    if (!window.confirm(`Excluir o ponto ${ponto.id}? Esta ação não pode ser desfeita.`)) return;

    const resultado = excluirPonto(ponto.id);
    setErro(resultado.ok ? null : resultado.erros.geral ?? "Não foi possível excluir.");
  }

  return (
    <div className="space-y-6">
      <BannerErro texto={erro} aoFechar={() => setErro(null)} />

      <Card className="p-6">
        <CardHeader className="p-0 mb-4 flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Pontos de Rede</CardTitle>
            <CardDescription>{pontos.length} pontos cadastrados</CardDescription>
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
                <th className="py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {pontos.map((ponto) => (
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
                  <td className="py-3">
                    <AcoesDaLinha
                      nome={ponto.id}
                      editarPara={`/configuracoes/editar-ponto/${encodeURIComponent(ponto.id)}`}
                      aoExcluir={() => remover(ponto)}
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

export default Rede;