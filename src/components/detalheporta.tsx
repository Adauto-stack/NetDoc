import type { ReactNode } from "react";
import type { PontoAdmin } from "./pontosadmindata";
import { useEquipamentos } from "./equipamentoscontexto";
import { nomeDoLocal } from "./localutils";
import { ultimoTeste } from "./equipamentoshelpers";
import { formatarData } from "./testesadmindata";
import StatusBadge from "./statusbadge";
import CategoriaBadge from "./categoriabadge";
import ResultadoBadge from "./resultadobadge";

interface DetalhePortaProps {
  equipamento: string;
  porta: number;
  ponto?: PontoAdmin;
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{titulo}</p>
      <dl className="space-y-1.5 text-sm">{children}</dl>
    </div>
  );
}

function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-muted-foreground">{rotulo}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

// Mostra o que está DOCUMENTADO para a porta, separando documentação, estado e certificação.
function DetalhePorta({ equipamento, porta, ponto }: DetalhePortaProps) {
  const { switches, patchPanels, locais, testes } = useEquipamentos();

  if (!ponto) {
    return (
      <div className="rounded-xl border bg-slate-50 p-4 text-sm">
        <p className="font-medium">
          Porta {porta} · {equipamento}
        </p>
        <p className="mt-1 text-muted-foreground">
          Sem associação registrada. Isso não significa que a porta esteja desconectada, apenas que
          nenhum ponto de rede foi documentado nela.
        </p>
      </div>
    );
  }

  const nomePatchPanel = ponto.patchPanelId
    ? patchPanels.find((p) => p.id === ponto.patchPanelId)?.nome ?? ponto.patchPanelId
    : "Não associado";
  const nomeSwitch = ponto.switchId
    ? switches.find((s) => s.id === ponto.switchId)?.nome ?? ponto.switchId
    : "Não associado";
  const teste = ultimoTeste(ponto.id, testes);

  return (
    <div className="space-y-4 rounded-xl border bg-slate-50 p-4">
      <p className="font-medium">
        Porta {porta} · {equipamento}
      </p>

      <Grupo titulo="Documentação">
        <Linha rotulo="Ponto de rede">
          <span className="text-blue-600">{ponto.id}</span>
        </Linha>
        <Linha rotulo="Localização">{nomeDoLocal(ponto.localId, locais)}</Linha>
        <Linha rotulo="Categoria do cabo">
          <CategoriaBadge categoria={ponto.categoria} />
        </Linha>
        <Linha rotulo="Cabeamento horizontal">
          {ponto.patchPanelId && ponto.portaPP !== null
            ? `${ponto.id} ↔ ${nomePatchPanel}, porta ${ponto.portaPP}`
            : "Não documentado"}
        </Linha>
        <Linha rotulo="Patch cord">
          {ponto.patchPanelId && ponto.portaPP !== null && ponto.switchId && ponto.portaSW !== null
            ? `${nomePatchPanel} p.${ponto.portaPP} → ${nomeSwitch} p.${ponto.portaSW}`
            : "Não documentado"}
        </Linha>
      </Grupo>

      <Grupo titulo="Estado do ponto">
        <Linha rotulo="Status registrado">
          <StatusBadge status={ponto.status} />
        </Linha>
      </Grupo>

      <Grupo titulo="Certificação">
        {teste ? (
          <>
            <Linha rotulo="Último laudo">
              {teste.id} · {formatarData(teste.data)}
            </Linha>
            <Linha rotulo="Resultado">
              <ResultadoBadge resultado={teste.resultado} />
            </Linha>
          </>
        ) : (
          <Linha rotulo="Último laudo">Sem laudo registrado</Linha>
        )}
      </Grupo>

      <p className="text-xs text-muted-foreground">
        Informações de documentação. Elas não confirmam a conexão física nem o funcionamento.
      </p>
    </div>
  );
}

export default DetalhePorta;