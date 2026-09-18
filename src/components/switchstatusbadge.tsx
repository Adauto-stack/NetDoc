import type { SwitchStatus } from "./switchdata";

interface SwitchStatusBadgeProps {
  status: SwitchStatus;
}

const estilos: Record<SwitchStatus, { fundo: string; texto: string; ponto: string }> = {
  Online: { fundo: "bg-emerald-50", texto: "text-emerald-700", ponto: "bg-emerald-500" },
  Manutenção: { fundo: "bg-amber-50", texto: "text-amber-700", ponto: "bg-amber-500" },
  Offline: { fundo: "bg-slate-100", texto: "text-slate-600", ponto: "bg-slate-400" },
};

function SwitchStatusBadge({ status }: SwitchStatusBadgeProps) {
  const estilo = estilos[status] ?? estilos.Offline;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${estilo.fundo} ${estilo.texto}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${estilo.ponto}`} />
      {status}
    </span>
  );
}

export default SwitchStatusBadge;