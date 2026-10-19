import type { PontoAdmin } from "./pontosadmindata";
import { racksAdmin } from "./racksadmindata";
import { testesAdmin, type TesteAdmin } from "./testesadmindata";
import { nomeDoLocal } from "./localutils";

// Local de um equipamento = local do rack onde ele está instalado
export function localDoRack(rackId: string) {
  const rack = racksAdmin.find((r) => r.id === rackId);
  return rack ? nomeDoLocal(rack.localId) : "—";
}

// Mapa "número da porta -> ponto de rede documentado nela", para o switch.
// ignorarPontoId: usado ao editar um ponto, para a porta dele mesmo não contar como ocupada.
export function pontosPorPortaDoSwitch(
  pontos: PontoAdmin[],
  switchId: string,
  ignorarPontoId?: string
): Map<number, PontoAdmin> {
  const mapa = new Map<number, PontoAdmin>();
  for (const ponto of pontos) {
    if (ponto.switchId === switchId && ponto.id !== ignorarPontoId) mapa.set(ponto.portaSW, ponto);
  }
  return mapa;
}

// Mesmo mapa, para o patch panel
export function pontosPorPortaDoPatchPanel(
  pontos: PontoAdmin[],
  patchPanelId: string,
  ignorarPontoId?: string
): Map<number, PontoAdmin> {
  const mapa = new Map<number, PontoAdmin>();
  for (const ponto of pontos) {
    if (ponto.patchPanelId === patchPanelId && ponto.id !== ignorarPontoId) mapa.set(ponto.portaPP, ponto);
  }
  return mapa;
}

export function maiorPorta(ocupacao: Map<number, PontoAdmin>) {
  return ocupacao.size > 0 ? Math.max(...ocupacao.keys()) : 0;
}

// Regra: o total de portas não pode ficar abaixo de uma porta que já tem ponto associado
export function erroDeReducao(total: number, ocupacao: Map<number, PontoAdmin>): string | null {
  const maior = maiorPorta(ocupacao);
  if (maior > total) {
    return `A porta ${maior} está associada ao ponto ${ocupacao.get(maior)?.id}. O total não pode ser menor que ${maior}.`;
  }
  return null;
}

// Último laudo de certificação do ponto (o histórico completo continua guardado)
export function ultimoTeste(pontoId: string): TesteAdmin | undefined {
  return testesAdmin
    .filter((teste) => teste.pontoId === pontoId)
    .sort((a, b) => b.data.localeCompare(a.data))[0];
}

export function quantidadeDeTestes(pontoId: string) {
  return testesAdmin.filter((teste) => teste.pontoId === pontoId).length;
}