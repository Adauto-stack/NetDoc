import type { PontoAdmin } from "./pontosadmindata";
import { PORTAS_MAX, PORTAS_MIN, validarFaixaDePortas } from "./equipamentosregra";

interface PainelPortasProps {
  tipo: "switch" | "patch";
  titulo: string;
  total: number;
  ocupacao: Map<number, PontoAdmin>; // porta -> ponto documentado nela
  selecionada: number | null;
  aoSelecionar: (porta: number) => void;
  // Modo seleção (cadastro de ponto): só portas sem associação podem ser escolhidas.
  modoSelecao?: boolean;
  aoClicarOcupada?: (porta: number, ponto: PontoAdmin) => void;
}

function PainelPortas({
  tipo,
  titulo,
  total,
  ocupacao,
  selecionada,
  aoSelecionar,
  modoSelecao = false,
  aoClicarOcupada,
}: PainelPortasProps) {
  if (validarFaixaDePortas(total) !== null) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        Informe o total de portas ({PORTAS_MIN} a {PORTAS_MAX}) para visualizar o painel.
      </div>
    );
  }

  // Switch: 2 fileiras com numeração em colunas (1 em cima, 2 embaixo...).
  // Patch panel: fileiras numeradas em sequência (1..24 em cima, 25..48 embaixo).
  const linhas = tipo === "switch" ? (total > 12 ? 2 : 1) : total > 24 ? 2 : 1;
  const colunas = Math.ceil(total / linhas);
  const portas = Array.from({ length: total }, (_, i) => i + 1);
  const documentadas = Array.from(ocupacao.keys()).filter((porta) => porta <= total).length;

  function clicar(numero: number, ponto?: PontoAdmin) {
    if (modoSelecao && ponto) {
      aoClicarOcupada?.(numero, ponto);
      return;
    }
    if (!modoSelecao && ponto && aoClicarOcupada) {
      aoClicarOcupada(numero, ponto);
      return;
    }
    aoSelecionar(numero);
  }

  function corDaPorta(numero: number, ponto?: PontoAdmin) {
    const escolhida = selecionada === numero;

    if (modoSelecao) {
      if (ponto) return "cursor-not-allowed bg-blue-500/35 text-blue-100";
      if (escolhida) return "bg-amber-400 font-semibold text-slate-900";
      return "bg-slate-600 text-slate-100 hover:bg-slate-400";
    }

    return ponto
      ? "bg-blue-500 text-white hover:bg-blue-400"
      : "bg-slate-600 text-slate-200 hover:bg-slate-500";
  }

  return (
    <div className="space-y-3">
      <div className={`rounded-xl p-4 text-white shadow-inner ${tipo === "switch" ? "bg-slate-800" : "bg-zinc-700"}`}>
        <div className="mb-3 flex items-center justify-between gap-3 text-xs">
          <span className="truncate font-medium">{titulo}</span>
          <span className="shrink-0 text-slate-300">
            {modoSelecao
              ? `${total} portas · ${total - documentadas} disponíveis`
              : `${total} portas · ${documentadas} com ponto documentado`}
          </span>
        </div>

        <div className="overflow-x-auto pb-1">
          <div
            className="grid gap-1.5"
            style={{
              minWidth: colunas * 32,
              gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${linhas}, auto)`,
              gridAutoFlow: tipo === "switch" ? "column" : "row",
            }}
          >
            {portas.map((numero) => {
              const ponto = ocupacao.get(numero);
              const ativa = selecionada === numero;

              return (
                <button
                  key={numero}
                  type="button"
                  onClick={() => clicar(numero, ponto)}
                  aria-pressed={ativa}
                  aria-label={`Porta ${numero}: ${ponto ? `ponto ${ponto.id}` : "sem associação registrada"}`}
                  title={ponto ? `Porta ${numero} · ${ponto.id}` : `Porta ${numero} · sem associação registrada`}
                  className={`flex h-9 items-center justify-center rounded text-[11px] font-medium transition-colors ${corDaPorta(numero, ponto)} ${
                    ativa ? "ring-2 ring-amber-400 ring-offset-2 ring-offset-slate-800" : ""
                  }`}
                >
                  {numero}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
        {modoSelecao ? (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-slate-600" /> Disponível
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-blue-500/35" /> Ocupada por outro ponto
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-amber-400" /> Porta escolhida
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-blue-500" /> Ponto documentado
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-slate-600" /> Sem associação registrada
            </span>
          </>
        )}
      </div>
    </div>
  );
}

export default PainelPortas;