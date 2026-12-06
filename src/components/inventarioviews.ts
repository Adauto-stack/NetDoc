import type { LocalRegistro, RackRegistro } from "./infraestruturaservice";
import { formatarData, type TesteAdmin } from "./testesadmindata";
import { nomeDoLocal } from "./localutils";
import { CATEGORIAS, type Inventario } from "./equipamentosregra";
import { pontosPorPortaDoPatchPanel, pontosPorPortaDoSwitch, ultimoTeste } from "./equipamentoshelpers";
import type { Status } from "./statusbadge";
import type { Resultado } from "./resultadobadge";
import type { SwitchStatus } from "./switchdata";

// ------------------------------------------------------------------
// Camada única de leitura: tudo que as páginas públicas mostram é CALCULADO
// a partir dos mesmos dados cadastrados em Configurações. Nada é digitado aqui.
// ------------------------------------------------------------------

export interface LinhaDePonto {
  id: string;
  local: string;
  patchPanel: string;
  portaPP: number | null;
  switchNome: string;
  portaSW: number | null;
  categoria: string;
  status: Status;
  ativo: boolean;
}

export interface PatchPanelView {
  id: string;
  nome: string;
  rack: string;
  local: string;
  portasUsadas: number; // portas com ponto DOCUMENTADO (não prova conexão física)
  portasTotal: number;
  categoria: string;
  ativo: boolean;
}

export interface SwitchView {
  id: string;
  nome: string;
  modelo: string;
  rack: string;
  local: string;
  ip: string;
  uplink: string;
  portasUsadas: number; // portas com ponto DOCUMENTADO
  portasTotal: number;
  status: SwitchStatus;
  ativo: boolean;
}

export interface EquipamentoDoRack {
  id: string;
  nome: string;
  tipo: "Switch" | "Patch panel" | "Servidor" | "Roteador";
  detalhe: string;
  portas: number;
  rackPosicaoU: number | null;
  alturaU: number;
  ativo: boolean;
}

export interface RackView {
  id: string;
  nome: string;
  local: string;
  tamanhoU: number;
  temperatura: number | string | null;
  ativo: boolean;
  equipamentos: EquipamentoDoRack[];
}

export interface LinhaDeLaudo {
  id: string;
  ponto: string;
  norma: string;
  next: string;
  atenuacao: string;
  data: string;
  tecnico: string;
  resultado: Resultado;
}

export interface EtiquetaView {
  dbId: string;
  ponto: string;
  local: string;
  patchPanelPorta: string;
  switchPorta: string;
  categoria: string;
}

export interface OcupacaoDeAndar {
  andar: string;
  usadas: number;
  livres: number;
}

export interface CategoriaDeCabo {
  categoria: string;
  pontos: number;
  cor: string;
}

export interface ResumoDoDashboard {
  pontos: { total: number; ativos: number };
  patchPanels: { total: number; portasTotal: number; portasDocumentadas: number };
  switches: { total: number; online: number };
  racks: { total: number; equipamentos: number };
  laudos: { realizados: number; aprovados: number; reprovados: number };
  // Conformidade = pontos cujo ÚLTIMO laudo foi PASS. "Sem laudo" = ponto nunca certificado.
  conformidade: { certificados: number; semLaudo: number };
}

export interface VisoesDoInventario {
  linhasDePontos: LinhaDePonto[];
  patchPanels: PatchPanelView[];
  switches: SwitchView[];
  racks: RackView[];
  laudos: LinhaDeLaudo[];
  etiquetas: EtiquetaView[];
  ocupacaoPorAndar: OcupacaoDeAndar[];
  categoriasDeCabo: CategoriaDeCabo[];
  resumo: ResumoDoDashboard;
}

const CORES_DE_CATEGORIA: Record<string, string> = {
  Cat6: "#1d4ed8",
  Cat6A: "#38bdf8",
  Cat5e: "#f59e0b",
};

function contarPortasAte(mapa: Map<number, unknown>, total: number) {
  let quantidade = 0;
  for (const porta of mapa.keys()) if (porta <= total) quantidade++;
  return quantidade;
}

function andarDoRack(rackId: string, racks: RackRegistro[], locais: LocalRegistro[]) {
  const rack = racks.find((item) => item.id === rackId);
  return locais.find((local) => local.id === rack?.localId)?.andar ?? "Sem andar";
}

function localDoRack(rackId: string, racks: RackRegistro[], locais: LocalRegistro[]) {
  const rack = racks.find((item) => item.id === rackId);
  return rack ? nomeDoLocal(rack.localId, locais) : "—";
}

const doisDigitos = (n: number) => String(n).padStart(2, "0");

export function montarVisoes(dados: Inventario, testes: TesteAdmin[] = []): VisoesDoInventario {
  const { locais, racks: racksCadastros, pontos, switches, patchPanels, dispositivos = [] } = dados;

  const nomePatchPanel = (id: string | null) => id ? patchPanels.find((p) => p.id === id)?.nome ?? id : "Não associado";
  const nomeSwitch = (id: string | null) => id ? switches.find((s) => s.id === id)?.nome ?? id : "Não associado";

  // ---- pontos
  const linhasDePontos: LinhaDePonto[] = pontos.map((ponto) => ({
    id: ponto.id,
    local: nomeDoLocal(ponto.localId, locais),
    patchPanel: nomePatchPanel(ponto.patchPanelId),
    portaPP: ponto.portaPP,
    switchNome: nomeSwitch(ponto.switchId),
    portaSW: ponto.portaSW,
    categoria: ponto.categoria,
    status: ponto.status,
    ativo: ponto.ativo !== false,
  }));

  const etiquetas: EtiquetaView[] = pontos.map((ponto) => ({
    dbId: ponto.dbId ?? ponto.id,
    ponto: ponto.id,
    local: nomeDoLocal(ponto.localId, locais),
    patchPanelPorta: ponto.patchPanelId && ponto.portaPP !== null
      ? `${nomePatchPanel(ponto.patchPanelId)}-${doisDigitos(ponto.portaPP)}`
      : "Não associado",
    switchPorta: ponto.switchId && ponto.portaSW !== null
      ? `${nomeSwitch(ponto.switchId)}-${doisDigitos(ponto.portaSW)}`
      : "Não associado",
    categoria: ponto.categoria,
  }));

  // ---- patch panels e switches (ocupação = portas com ponto documentado)
  const patchPanelsView: PatchPanelView[] = patchPanels.map((pp) => ({
    id: pp.id,
    nome: pp.nome,
    rack: pp.rackId,
    local: localDoRack(pp.rackId, racksCadastros, locais),
    portasUsadas: contarPortasAte(pontosPorPortaDoPatchPanel(pontos, pp.id), pp.portasTotal),
    portasTotal: pp.portasTotal,
    categoria: pp.categoria,
    ativo: pp.ativo !== false,
  }));

  const switchesView: SwitchView[] = switches.map((sw) => ({
    id: sw.id,
    nome: sw.nome,
    modelo: sw.modelo,
    rack: sw.rackId,
    local: localDoRack(sw.rackId, racksCadastros, locais),
    ip: sw.ip,
    uplink: sw.uplink,
    portasUsadas: contarPortasAte(pontosPorPortaDoSwitch(pontos, sw.id), sw.portasTotal),
    portasTotal: sw.portasTotal,
    status: sw.status,
    ativo: sw.ativo !== false,
  }));

  // ---- racks: ocupação derivada das posições persistidas dos equipamentos
  const racks: RackView[] = racksCadastros.map((rack) => ({
    id: rack.id,
    nome: rack.nome,
    local: nomeDoLocal(rack.localId, locais),
    tamanhoU: rack.tamanhoU,
    temperatura: rack.temperatura,
    ativo: rack.ativo !== false,
    equipamentos: [
      ...switches
        .filter((s) => s.rackId === rack.id)
        .map((s): EquipamentoDoRack => ({
          id: s.id, nome: s.nome, tipo: "Switch", detalhe: s.modelo, portas: s.portasTotal,
          rackPosicaoU: s.rackPosicaoU, alturaU: s.alturaU, ativo: s.ativo !== false,
        })),
      ...patchPanels
        .filter((p) => p.rackId === rack.id)
        .map((p): EquipamentoDoRack => ({
          id: p.id, nome: p.nome, tipo: "Patch panel", detalhe: p.categoria, portas: p.portasTotal,
          rackPosicaoU: p.rackPosicaoU, alturaU: p.alturaU, ativo: p.ativo !== false,
        })),
      ...dispositivos
        .filter((dispositivo): dispositivo is typeof dispositivo & { tipo: "Servidor" | "Roteador" } =>
          dispositivo.rackId === rack.id &&
          (dispositivo.tipo === "Servidor" || dispositivo.tipo === "Roteador"))
        .map((dispositivo): EquipamentoDoRack => ({
          id: `dispositivo-${dispositivo.id}`,
          nome: dispositivo.identificacao,
          tipo: dispositivo.tipo,
          detalhe: dispositivo.tipo === "Servidor" ? "Equipamento final" : "Dispositivo de rede",
          portas: 0,
          rackPosicaoU: dispositivo.rackPosicaoU,
          alturaU: dispositivo.alturaU,
          ativo: dispositivo.ativo !== false,
        })),
    ],
  }));

  // ---- laudos (mais recentes primeiro)
  const laudos: LinhaDeLaudo[] = [...testes]
    .sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id))
    .map((teste) => ({
      id: teste.id,
      ponto: teste.pontoId,
      norma: teste.norma,
      next: `${teste.next.toFixed(1)} dB`,
      atenuacao: `${teste.atenuacao.toFixed(1)} dB`,
      data: formatarData(teste.data),
      tecnico: teste.tecnico,
      resultado: teste.resultado,
    }));

  // ---- gráficos do dashboard
  const porAndar = new Map<string, { usadas: number; total: number }>();
  for (const pp of patchPanelsView) {
    const andar = andarDoRack(pp.rack, racksCadastros, locais);
    const atual = porAndar.get(andar) ?? { usadas: 0, total: 0 };
    atual.usadas += pp.portasUsadas;
    atual.total += pp.portasTotal;
    porAndar.set(andar, atual);
  }
  const ocupacaoPorAndar: OcupacaoDeAndar[] = [...porAndar.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "pt-BR"))
    .map(([andar, v]) => ({ andar, usadas: v.usadas, livres: v.total - v.usadas }));

  const categoriasDeCabo: CategoriaDeCabo[] = CATEGORIAS.map((categoria) => ({
    categoria,
    pontos: pontos.filter((p) => p.categoria === categoria).length,
    cor: CORES_DE_CATEGORIA[categoria] ?? "#94a3b8",
  })).filter((item) => item.pontos > 0);

  // ---- indicadores
  const aprovados = testes.filter((t) => t.resultado === "PASS").length;
  const certificados = pontos.filter((p) => ultimoTeste(p.id, testes)?.resultado === "PASS").length;
  const semLaudo = pontos.filter((p) => ultimoTeste(p.id, testes) === undefined).length;

  const resumo: ResumoDoDashboard = {
    pontos: { total: pontos.length, ativos: pontos.filter((p) => p.status === "Ativo").length },
    patchPanels: {
      total: patchPanelsView.length,
      portasTotal: patchPanelsView.reduce((soma, pp) => soma + pp.portasTotal, 0),
      portasDocumentadas: patchPanelsView.reduce((soma, pp) => soma + pp.portasUsadas, 0),
    },
    switches: { total: switchesView.length, online: switchesView.filter((s) => s.status === "Online").length },
    racks: { total: racks.length, equipamentos: racks.reduce((soma, r) => soma + r.equipamentos.length, 0) },
    laudos: { realizados: testes.length, aprovados, reprovados: testes.length - aprovados },
    conformidade: { certificados, semLaudo },
  };

  return {
    linhasDePontos,
    patchPanels: patchPanelsView,
    switches: switchesView,
    racks,
    laudos,
    etiquetas,
    ocupacaoPorAndar,
    categoriasDeCabo,
    resumo,
  };
}