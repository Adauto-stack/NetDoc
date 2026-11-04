import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Cable, MapPin, Router } from "lucide-react";
import Layout from "../components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useEquipamentos } from "../components/equipamentoscontexto";

function PontoRedeDetalhe() {
  const { id } = useParams<{ id: string }>();
  const { locais, racks, switches, patchPanels, pontos, carregando, erroCarregamento } = useEquipamentos();
  const ponto = pontos.find((item) => item.dbId === id || item.id === id);
  const local = locais.find((item) => item.id === ponto?.localId);
  const patchPanel = patchPanels.find((item) => item.id === ponto?.patchPanelId);
  const rackPatch = racks.find((item) => item.id === patchPanel?.rackId);
  const sw = switches.find((item) => item.id === ponto?.switchId);
  const rackSwitch = racks.find((item) => item.id === sw?.rackId);

  const linhas = ponto
    ? [
        ["Identificação", ponto.id],
        ["Local", local?.nome ?? "Não informado"],
        ["Bloco", local?.bloco ?? "Não informado"],
        ["Descrição do local", local?.descricao || "Não informado"],
        ["Status", ponto.status],
        ["Categoria do cabo", ponto.categoria],
        ["Patch panel", patchPanel?.nome ?? "Não informado"],
        ["Porta do patch panel", String(ponto.portaPP)],
        ["Rack do patch panel", rackPatch?.nome ?? "Não informado"],
        ["Switch", sw?.nome ?? "Não informado"],
        ["Porta do switch", String(ponto.portaSW)],
        ["Rack do switch", rackSwitch?.nome ?? "Não informado"],
      ]
    : [];

  return (
    <div>
      <Layout Titulo="Informações do ponto de rede" descricao="Detalhes do ponto identificado pela etiqueta" />
      <div className="space-y-5 p-5">
        <Link
          to="/pontos-de-rede"
          className="inline-flex h-8 items-center gap-2 rounded-lg border border-input px-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <ArrowLeft size={16} /> Voltar aos pontos de rede
        </Link>

        {carregando && <p role="status" className="text-sm text-muted-foreground">Carregando informações do ponto...</p>}
        {erroCarregamento && <p role="alert" className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">{erroCarregamento}</p>}

        {!carregando && !ponto && (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              O ponto solicitado não foi encontrado. Ele pode ter sido excluído ou o link da etiqueta pode estar desatualizado.
            </CardContent>
          </Card>
        )}

        {ponto && (
          <Card className="max-w-3xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cable size={20} className="text-blue-500" />
                {ponto.id}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-5 flex flex-wrap gap-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1 rounded-full border px-3 py-1">
                  <MapPin size={14} /> {local?.nome ?? "Local não informado"}{local?.bloco ? ` · ${local.bloco}` : ""}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border px-3 py-1">
                  <Router size={14} /> {sw?.nome ?? "Switch não informado"} · porta {ponto.portaSW}
                </span>
              </div>
              <dl className="grid gap-x-6 sm:grid-cols-2">
                {linhas.map(([rotulo, valor]) => (
                  <div key={rotulo} className="border-b py-3 last:border-0">
                    <dt className="text-xs text-muted-foreground">{rotulo}</dt>
                    <dd className="mt-1 break-words text-sm font-medium">{valor}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export default PontoRedeDetalhe;
