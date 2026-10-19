import { Check } from "lucide-react";

interface EtapasPontoProps {
  etapas: string[];
  atual: number; // índice da etapa ativa (começa em 0)
}

// Indicador de progresso do cadastro: Ponto → Switch → Patch panel
function EtapasPonto({ etapas, atual }: EtapasPontoProps) {
  return (
    <ol className="flex items-center gap-3">
      {etapas.map((nome, indice) => {
        const concluida = indice < atual;
        const ativa = indice === atual;

        return (
          <li
            key={nome}
            aria-current={ativa ? "step" : undefined}
            className="flex flex-1 items-center gap-3 last:flex-none"
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                concluida
                  ? "bg-blue-600 text-white"
                  : ativa
                    ? "bg-blue-600 text-white ring-4 ring-blue-100"
                    : "bg-slate-100 text-slate-500"
              }`}
            >
              {concluida ? <Check size={16} strokeWidth={3} /> : indice + 1}
            </span>
            <span className={`text-sm font-medium ${ativa || concluida ? "text-slate-900" : "text-slate-500"}`}>
              {nome}
            </span>
            {indice < etapas.length - 1 && (
              <span className={`h-px flex-1 ${concluida ? "bg-blue-600" : "bg-slate-200"}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default EtapasPonto;