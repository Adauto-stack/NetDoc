export function calcularPercentual(usadas: number, total: number) {
  // Limita em 100% para casos como uplink extra que ultrapassa a contagem nominal de portas
  return Math.min(Math.round((usadas / total) * 100), 100);
}

export function corDaBarra(percentual: number) {
  if (percentual >= 100) return "bg-red-500";
  if (percentual >= 70) return "bg-amber-500";
  return "bg-blue-600";
}