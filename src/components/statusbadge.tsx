export type Status = "Ativo" | "Inativo" | "Defeito" | "Reservado";

interface StatusBadgeProps {
  status: Status;
}

const estilos: Record<Status, { ponto: string; texto: string }> = {
  Ativo: { ponto: "bg-emerald-500", texto: "text-emerald-600" },
  Inativo: { ponto: "bg-slate-400", texto: "text-slate-500" },
  Defeito: { ponto: "bg-red-500", texto: "text-red-600" },
  Reservado: { ponto: "bg-blue-500", texto: "text-blue-600" },
};

function StatusBadge({ status }: StatusBadgeProps) {
  const estilo = estilos[status] ?? estilos.Inativo;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${estilo.texto}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${estilo.ponto}`} />
      {status}
    </span>
  );
}

export default StatusBadge;