import { Card } from "@/components/ui/card";
import { StretchHorizontal } from "lucide-react";
import type { RackView } from "./inventarioviews";

function RackCard({ nome, local, tamanhoU, temperatura, equipamentos, ativo }: RackView) {
  const porUnidade = new Map<number, (typeof equipamentos)[number]>();
  for (const equipamento of equipamentos) {
    if (equipamento.rackPosicaoU === null) continue;
    for (let unidade = equipamento.rackPosicaoU; unidade >= equipamento.rackPosicaoU - equipamento.alturaU + 1; unidade -= 1) {
      if (unidade >= 1 && unidade <= tamanhoU) porUnidade.set(unidade, equipamento);
    }
  }
  const unidadesOcupadas = porUnidade.size;
  const ocupanteDaUnidade = (unidade: number) => equipamentos.find(
    (equipamento) => equipamento.rackPosicaoU === unidade,
  );
  const linhas = [];
  for (let unidade = tamanhoU; unidade >= 1;) {
    const equipamento = ocupanteDaUnidade(unidade);
    if (equipamento && equipamento.rackPosicaoU !== null) {
      const alturaVisivel = Math.min(equipamento.alturaU, unidade);
      linhas.push(
        <div
          key={`rack-${unidade}`}
          className="flex min-h-8 items-center gap-3 border-b border-blue-900/20 bg-blue-50 px-3 text-xs dark:bg-blue-950/40"
          style={{ gridRow: `span ${alturaVisivel}` }}
        >
          <span className="w-9 shrink-0 font-mono text-muted-foreground">U{String(unidade).padStart(2, "0")}</span>
          <span className="min-w-0 truncate font-medium text-blue-700 dark:text-blue-200">
            {equipamento.nome} · {equipamento.alturaU}U
          </span>
        </div>,
      );
      unidade -= alturaVisivel;
    } else {
      linhas.push(
        <div key={`rack-${unidade}`} className="flex min-h-8 items-center gap-3 border-b px-3 text-xs">
          <span className="w-9 shrink-0 font-mono text-muted-foreground">U{String(unidade).padStart(2, "0")}</span>
          <span className="text-muted-foreground">Livre</span>
        </div>,
      );
      unidade -= 1;
    }
  }

  return (
    <Card className={`p-6 ${!ativo ? "border-muted-foreground/30 bg-muted/40 text-muted-foreground" : ""}`}>
      <div className="flex items-center gap-3 mb-5">
        <span className={`rounded-lg p-2 ${ativo ? "bg-blue-50 text-blue-600" : "bg-muted text-muted-foreground"}`}>
          <StretchHorizontal size={20} strokeWidth={2} />
        </span>
        <div>
          <p className={`font-semibold ${ativo ? "text-blue-600" : "text-muted-foreground"}`}>{nome}</p>
          <p className="text-sm text-muted-foreground">{local}{!ativo && " · Inativo"}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-5 sm:grid-cols-4">
        <div className="bg-slate-50 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Tamanho</p>
          <p className="font-semibold">{tamanhoU}U</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Equip.</p>
          <p className="font-semibold">{equipamentos.length}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Temp.</p>
          <p className="font-semibold">{temperatura == null ? "Não informado" : `${temperatura} °C`}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Ocupação</p>
          <p className="font-semibold">{unidadesOcupadas}/{tamanhoU}U</p>
        </div>
      </div>

      <p className="text-xs text-muted-foreground uppercase font-medium mb-2">Unidades do rack</p>
      <div
        className="mb-5 grid max-h-[34rem] overflow-y-auto rounded-lg border"
        style={{ gridTemplateRows: `repeat(${tamanhoU}, minmax(2rem, auto))` }}
        aria-label={`Ocupação do rack ${nome}, ${tamanhoU} unidades`}
      >
        {linhas}
      </div>

      <p className="text-xs text-muted-foreground uppercase font-medium mb-2">Equipamentos no rack</p>

      {equipamentos.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum equipamento cadastrado neste rack.</p>
      ) : (
        <ul className="space-y-2">
          {equipamentos.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <p className="font-medium">{item.nome}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {item.tipo} · {item.detalhe} · {item.alturaU}U ·{" "}
                  {item.rackPosicaoU === null ? "Posição não definida" : `U${item.rackPosicaoU}`}
                  {!item.ativo && " · Inativo"}
                </p>
              </div>
              {item.portas > 0 && <span className="shrink-0 text-xs text-muted-foreground">{item.portas} portas</span>}
            </li>
          ))}
        </ul>
      )}

    </Card>
  );
}

export default RackCard;