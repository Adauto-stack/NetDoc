export function calcularPercentual(usadas: number, total: number) {
  return Math.round((usadas / total) * 100);
}

// A partir de 70% de ocupação, destaca a barra em âmbar como alerta de capacidade
export function corDaBarra(percentual: number) {
  return percentual >= 70 ? "bg-amber-500" : "bg-blue-600";
}