export type Resultado = "PASS" | "FAIL";

interface ResultadoBadgeProps {
  resultado: Resultado;
}

const estilos: Record<Resultado, { fundo: string; texto: string; ponto: string }> = {
  PASS: { fundo: "bg-emerald-50", texto: "text-emerald-700", ponto: "bg-emerald-500" },
  FAIL: { fundo: "bg-red-50", texto: "text-red-700", ponto: "bg-red-500" },
};

function ResultadoBadge({ resultado }: ResultadoBadgeProps) {
  const estilo = estilos[resultado];
  const rotulo = resultado === "PASS" ? "Aprovado" : "Reprovado";

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${estilo.fundo} ${estilo.texto}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${estilo.ponto}`} />
      {rotulo}
    </span>
  );
}

export default ResultadoBadge;