import type { CSSProperties } from "react";
import EtiquetaCard from "./etiquetacard";
import { useInventario } from "./useinventario";
import EstadoVazio from "./estadovazio";

interface EtiquetaGridProps {
  modoSelecao: "unica" | "multiplas" | null;
  selecionadas: Set<string>;
  larguraMm: number;
  alturaMm: number;
  aoAlternarSelecao: (id: string) => void;
  aoSelecionarTodas: (ids: string[]) => void;
}

function EtiquetaGrid({
  modoSelecao,
  selecionadas,
  larguraMm,
  alturaMm,
  aoAlternarSelecao,
  aoSelecionarTodas,
}: EtiquetaGridProps) {
  const { etiquetas } = useInventario();

  if (etiquetas.length === 0) {
    return <EstadoVazio mensagem="Nenhum ponto de rede cadastrado para gerar etiquetas." aba="rede" />;
  }

  return (
    <div
      className="print-area grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
      data-print-mode={modoSelecao ? "selected" : "all"}
      style={{
        "--etiqueta-largura": `${larguraMm}mm`,
        "--etiqueta-altura": `${alturaMm}mm`,
      } as CSSProperties}
    >
      {modoSelecao === "multiplas" && (
        <div className="no-print flex items-center justify-between rounded-lg border bg-card px-3 py-2 text-sm md:col-span-2 xl:col-span-3">
          <span>{selecionadas.size} de {etiquetas.length} etiqueta(s) selecionada(s)</span>
          <div className="flex gap-2">
            <button
              type="button"
              className="text-blue-600 hover:underline"
              onClick={() => aoSelecionarTodas(etiquetas.map((item) => item.dbId))}
            >
              Selecionar todas
            </button>
            <button type="button" className="text-muted-foreground hover:underline" onClick={() => aoSelecionarTodas([])}>
              Limpar seleção
            </button>
          </div>
        </div>
      )}
      {etiquetas.map((etiqueta) => (
        <EtiquetaCard
          key={etiqueta.ponto}
          {...etiqueta}
          modoSelecao={modoSelecao}
          selecionada={selecionadas.has(etiqueta.dbId)}
          aoAlternarSelecao={aoAlternarSelecao}
        />
      ))}
    </div>
  );
}

export default EtiquetaGrid;