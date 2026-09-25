export function calcularPercentual(ocupado: number, total: number) {
  return Math.round((ocupado / total) * 100);
}