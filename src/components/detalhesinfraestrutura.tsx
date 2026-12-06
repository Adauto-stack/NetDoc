import { useState } from "react";
import { Cable, MapPin, Router, Server, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEquipamentos } from "./equipamentoscontexto";
import type { PontoAdmin } from "./pontosadmindata";
import { pontosPorPortaDoPatchPanel, pontosPorPortaDoSwitch } from "./equipamentoshelpers";
import PainelPortas from "./painelportas";
import DetalhePorta from "./detalheporta";
import StatusBadge from "./statusbadge";
import CategoriaBadge from "./categoriabadge";

function PainelPortasConsulta({
  tipo,
  equipamentoId,
  portaInicial,
}: {
  tipo: "switch" | "patch";
  equipamentoId: string;
  portaInicial?: number;
}) {
  const { switches, patchPanels, pontos } = useEquipamentos();
  const equipamento = tipo === "switch"
    ? switches.find((item) => item.id === equipamentoId)
    : patchPanels.find((item) => item.id === equipamentoId);
  const titulo = equipamento?.nome ?? "Equipamento";
  const total = equipamento?.portasTotal ?? 0;
  const [portaSelecionada, setPortaSelecionada] = useState<number | null>(portaInicial ?? null);
  const ocupacao = tipo === "switch"
    ? pontosPorPortaDoSwitch(pontos, equipamentoId)
    : pontosPorPortaDoPatchPanel(pontos, equipamentoId);
  const pontoSelecionado = portaSelecionada === null ? undefined : ocupacao.get(portaSelecionada);

  if (!equipamento) {
    return <p role="alert" className="text-sm text-muted-foreground">Equipamento não encontrado no cadastro atual.</p>;
  }

  return (
    <div className="space-y-4">
      <PainelPortas
        tipo={tipo}
        titulo={titulo}
        total={total}
        ocupacao={ocupacao}
        selecionada={portaSelecionada}
        aoSelecionar={setPortaSelecionada}
        aoClicarOcupada={(porta) => setPortaSelecionada(porta)}
      />
      {portaSelecionada !== null && (
        <DetalhePorta equipamento={titulo} porta={portaSelecionada} ponto={pontoSelecionado} />
      )}
      <p className="text-xs text-muted-foreground">
        A cor cinza indica ausência de associação documentada; não confirma que a porta esteja fisicamente livre ou funcionando.
      </p>
    </div>
  );
}

export function DetalhePontoSelecionado({
  ponto,
  aoFechar,
}: {
  ponto: PontoAdmin;
  aoFechar?: () => void;
}) {
  const { locais } = useEquipamentos();
  const [equipamentoExibido, setEquipamentoExibido] = useState<"switch" | "patch">("switch");
  const local = locais.find((item) => item.id === ponto.localId);
  const temSwitch = ponto.switchId !== null && ponto.portaSW !== null;
  const temPatchPanel = ponto.patchPanelId !== null && ponto.portaPP !== null;

  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <CardTitle className="flex items-center gap-2">
          <Cable size={18} className="text-blue-500" />
          Informações do ponto {ponto.id}
        </CardTitle>
        {aoFechar && (
          <Button type="button" variant="ghost" size="icon" aria-label="Fechar detalhes do ponto" onClick={aoFechar}>
            <X size={16} />
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-5">
        <dl className="grid gap-x-6 sm:grid-cols-2">
          <div className="border-b py-2">
            <dt className="text-xs text-muted-foreground">Local</dt>
            <dd className="mt-1 flex items-center gap-1 text-sm font-medium">
              <MapPin size={14} /> {local?.nome ?? "Não Atribuído"}{local?.andar ? ` · ${local.andar}` : ""}
            </dd>
          </div>
          <div className="border-b py-2">
            <dt className="text-xs text-muted-foreground">Categoria do cabo</dt>
            <dd className="mt-1"><CategoriaBadge categoria={ponto.categoria} /></dd>
          </div>
          <div className="border-b py-2">
            <dt className="text-xs text-muted-foreground">Status registrado</dt>
            <dd className="mt-1"><StatusBadge status={ponto.status} /></dd>
          </div>
          <div className="border-b py-2">
            <dt className="text-xs text-muted-foreground">Código do ponto</dt>
            <dd className="mt-1 text-sm font-medium">{ponto.id}</dd>
          </div>
        </dl>

        <div className="space-y-3">
          <div>
            <p className="text-sm font-semibold">Porta associada</p>
            <p className="text-xs text-muted-foreground">Conexões ainda não documentadas podem ser preenchidas na edição do ponto.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {temSwitch && (
              <Button type="button" size="sm" variant={equipamentoExibido === "switch" ? "default" : "outline"} onClick={() => setEquipamentoExibido("switch")}>
                <Router size={15} /> Switch · porta {ponto.portaSW}
              </Button>
            )}
            {temPatchPanel && (
              <Button type="button" size="sm" variant={equipamentoExibido === "patch" ? "default" : "outline"} onClick={() => setEquipamentoExibido("patch")}>
                <Server size={15} /> Patch panel · porta {ponto.portaPP}
              </Button>
            )}
          </div>
          {equipamentoExibido === "switch" && ponto.switchId !== null && ponto.portaSW !== null ? (
            <PainelPortasConsulta key={`switch:${ponto.switchId}`} tipo="switch" equipamentoId={ponto.switchId} portaInicial={ponto.portaSW} />
          ) : equipamentoExibido === "patch" && ponto.patchPanelId !== null && ponto.portaPP !== null ? (
            <PainelPortasConsulta key={`patch:${ponto.patchPanelId}`} tipo="patch" equipamentoId={ponto.patchPanelId} portaInicial={ponto.portaPP} />
          ) : ponto.switchId !== null && ponto.portaSW !== null ? (
            <PainelPortasConsulta key={`switch:${ponto.switchId}`} tipo="switch" equipamentoId={ponto.switchId} portaInicial={ponto.portaSW} />
          ) : ponto.patchPanelId !== null && ponto.portaPP !== null ? (
            <PainelPortasConsulta key={`patch:${ponto.patchPanelId}`} tipo="patch" equipamentoId={ponto.patchPanelId} portaInicial={ponto.portaPP} />
          ) : (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              Nenhuma porta de switch ou Patch Panel foi associada a este ponto.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function DetalheEquipamentoSelecionado({
  tipo,
  equipamentoId,
  aoFechar,
}: {
  tipo: "switch" | "patch";
  equipamentoId: string;
  aoFechar: () => void;
}) {
  const { switches, patchPanels, racks, locais } = useEquipamentos();
  const sw = tipo === "switch" ? switches.find((item) => item.id === equipamentoId) : undefined;
  const patchPanel = tipo === "patch" ? patchPanels.find((item) => item.id === equipamentoId) : undefined;
  const equipamento = sw ?? patchPanel;
  const rack = racks.find((item) => item.id === equipamento?.rackId);
  const local = locais.find((item) => item.id === rack?.localId);

  if (!equipamento) return null;

  return (
    <Card className="mt-4">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <CardTitle className="flex items-center gap-2">
          {tipo === "switch" ? <Router size={18} className="text-cyan-600" /> : <Server size={18} className="text-indigo-500" />}
          Informações de {equipamento.nome}
        </CardTitle>
        <Button type="button" variant="ghost" size="icon" aria-label="Fechar detalhes do equipamento" onClick={aoFechar}>
          <X size={16} />
        </Button>
      </CardHeader>
      <CardContent className="space-y-5">
        <dl className="grid gap-x-6 sm:grid-cols-2">
          <div className="border-b py-2">
            <dt className="text-xs text-muted-foreground">Local</dt>
            <dd className="mt-1 text-sm font-medium">{local?.nome ?? "Não Atribuído"}{local?.andar ? ` · ${local.andar}` : ""}</dd>
          </div>
          <div className="border-b py-2">
            <dt className="text-xs text-muted-foreground">Rack</dt>
            <dd className="mt-1 text-sm font-medium">{rack?.nome ?? "Não informado"}</dd>
          </div>
          {sw ? (
            <>
              <div className="border-b py-2">
                <dt className="text-xs text-muted-foreground">Modelo</dt>
                <dd className="mt-1 text-sm font-medium">{sw.modelo}</dd>
              </div>
              <div className="border-b py-2">
                <dt className="text-xs text-muted-foreground">Endereço IP</dt>
                <dd className="mt-1 text-sm font-medium">{sw.ip}</dd>
              </div>
              <div className="border-b py-2">
                <dt className="text-xs text-muted-foreground">Uplink</dt>
                <dd className="mt-1 text-sm font-medium">{sw.uplink}</dd>
              </div>
              <div className="border-b py-2">
                <dt className="text-xs text-muted-foreground">Status</dt>
                <dd className="mt-1 text-sm font-medium">{sw.status}</dd>
              </div>
            </>
          ) : patchPanel ? (
            <div className="border-b py-2">
              <dt className="text-xs text-muted-foreground">Categoria</dt>
              <dd className="mt-1"><CategoriaBadge categoria={patchPanel.categoria} /></dd>
            </div>
          ) : null}
          <div className="border-b py-2">
            <dt className="text-xs text-muted-foreground">Portas documentadas</dt>
            <dd className="mt-1 text-sm font-medium">{equipamento.portasTotal}</dd>
          </div>
        </dl>
        <div className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold">Painel de portas</h3>
            <p className="text-xs text-muted-foreground">Azul indica uma associação de ponto documentada; cinza indica que não há associação registrada.</p>
          </div>
          <PainelPortasConsulta key={`${tipo}:${equipamentoId}`} tipo={tipo} equipamentoId={equipamentoId} />
        </div>
      </CardContent>
    </Card>
  );
}
