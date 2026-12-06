import type { DispositivoRegistro, LocalRegistro, RackRegistro } from "./infraestruturaservice";
import { STATUS_DE_PONTO, type PontoAdmin } from "./pontosadmindata";
import type { SwitchAdmin, DadosSwitch } from "./switchesadmindata";
import type { PatchPanelAdmin, DadosPatchPanel } from "./patchpanelsadmindata";
import {
  erroDeReducao,
  pontosPorPortaDoPatchPanel,
  pontosPorPortaDoSwitch,
  quantidadeDeTestes,
} from "./equipamentoshelpers";

// Faixa aceita de portas por equipamento (o banco tem a mesma regra em um CHECK)
export const PORTAS_MIN = 8;
export const PORTAS_MAX = 96;

export type Erros = Record<string, string>;
export type Resultado = { ok: true } | { ok: false; erros: Erros };
export type ModoDeSalvar = "criar" | "editar";

export const sucesso: Resultado = { ok: true };
export const falha = (erros: Erros): Resultado => ({ ok: false, erros });

export const CATEGORIAS = ["Cat5e", "Cat6", "Cat6A"];

// Tudo o que as regras precisam consultar (no backend isso virá do banco)
export interface Inventario {
  locais: LocalRegistro[];
  racks: RackRegistro[];
  dispositivos?: DispositivoRegistro[];
  pontos: PontoAdmin[];
  switches: SwitchAdmin[];
  patchPanels: PatchPanelAdmin[];
}

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const CODIGO_DE_PONTO = /^[A-Za-z0-9._-]+$/;

export function ipValido(ip: string) {
  return IPV4.test(ip.trim());
}

function mesmoTexto(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function validarFaixaDePortas(total: number): string | null {
  if (!Number.isInteger(total)) return "Informe o total de portas como número inteiro.";
  if (total < PORTAS_MIN) return `O mínimo é ${PORTAS_MIN} portas.`;
  if (total > PORTAS_MAX) return `O máximo é ${PORTAS_MAX} portas.`;
  return null;
}

function validarPosicaoRack(
  erros: Erros,
  dados: { rackId: string; rackPosicaoU: number | null; alturaU: number },
  rackAtual: RackRegistro | undefined,
  ocupados: Array<{ rackId: string; rackPosicaoU: number | null; alturaU: number; id: string; nome: string; origem: "switch" | "patch" }>,
  idAtual: string | undefined,
  origemAtual: "switch" | "patch",
) {
  if (!Number.isInteger(dados.alturaU) || dados.alturaU < 1) {
    erros.alturaU = "A altura deve ser um número inteiro maior que zero.";
    return;
  }
  if (!rackAtual) return;
  if (dados.alturaU > rackAtual.tamanhoU) {
    erros.alturaU = `A altura não pode ultrapassar a capacidade de ${rackAtual.tamanhoU}U do rack.`;
    return;
  }
  if (dados.rackPosicaoU === null) return;
  if (!Number.isInteger(dados.rackPosicaoU) || dados.rackPosicaoU < 1) {
    erros.rackPosicaoU = "Selecione uma posição em U válida.";
    return;
  }
  const posicaoSuperior = dados.rackPosicaoU;
  const uInferior = posicaoSuperior - dados.alturaU + 1;
  if (posicaoSuperior > rackAtual.tamanhoU || uInferior < 1) {
    erros.rackPosicaoU = `A altura informada não cabe entre U1 e U${rackAtual.tamanhoU}.`;
    return;
  }

  const conflito = ocupados.find((equipamento) => {
    if (
      (equipamento.id === idAtual && equipamento.origem === origemAtual) ||
      equipamento.rackId !== dados.rackId ||
      equipamento.rackPosicaoU === null
    ) return false;
    const outroUInferior = equipamento.rackPosicaoU - equipamento.alturaU + 1;
    return uInferior <= equipamento.rackPosicaoU && outroUInferior <= posicaoSuperior;
  });
  if (conflito) erros.rackPosicaoU = `A faixa U${posicaoSuperior}–U${uInferior} conflita com ${conflito.nome}.`;
}

// ---------------------------------------------------------------- switches

// idAtual = id do equipamento que está sendo editado (undefined ao cadastrar)
export function validarSwitch(
  dados: DadosSwitch,
  idAtual: string | undefined,
  existentes: SwitchAdmin[],
  patchPanels: PatchPanelAdmin[],
  pontos: PontoAdmin[],
  racks: RackRegistro[]
): Erros {
  const erros: Erros = {};
  const outros = existentes.filter((s) => s.id !== idAtual);

  if (!dados.nome.trim()) erros.nome = "Informe o nome do switch.";
  else if (outros.some((s) => mesmoTexto(s.nome, dados.nome))) erros.nome = "Já existe um switch com esse nome.";

  if (!dados.modelo.trim()) erros.modelo = "Informe o modelo.";

  if (!racks.some((r) => r.id === dados.rackId && r.ativo !== false)) erros.rackId = "Selecione um rack ativo.";
  validarPosicaoRack(
    erros,
    dados,
    racks.find((rack) => rack.id === dados.rackId),
    [
      ...existentes.map((item) => ({ ...item, origem: "switch" as const })),
      ...patchPanels.map((item) => ({ ...item, origem: "patch" as const })),
    ],
    idAtual,
    "switch",
  );

  if (!ipValido(dados.ip)) erros.ip = "IP inválido. Use o formato 10.10.1.11.";
  else if (outros.some((s) => s.ip.trim() === dados.ip.trim())) erros.ip = "Esse IP já está em uso por outro switch.";

  if (!dados.uplink.trim()) erros.uplink = "Informe o uplink.";

  const erroFaixa = validarFaixaDePortas(dados.portasTotal);
  if (erroFaixa) erros.portasTotal = erroFaixa;
  else if (idAtual) {
    const erroReducao = erroDeReducao(dados.portasTotal, pontosPorPortaDoSwitch(pontos, idAtual));
    if (erroReducao) erros.portasTotal = erroReducao;
  }

  return erros;
}

// ------------------------------------------------------------ patch panels

export function validarPatchPanel(
  dados: DadosPatchPanel,
  idAtual: string | undefined,
  existentes: PatchPanelAdmin[],
  switches: SwitchAdmin[],
  pontos: PontoAdmin[],
  racks: RackRegistro[]
): Erros {
  const erros: Erros = {};
  const outros = existentes.filter((p) => p.id !== idAtual);

  if (!dados.nome.trim()) erros.nome = "Informe o nome do patch panel.";
  else if (outros.some((p) => mesmoTexto(p.nome, dados.nome))) erros.nome = "Já existe um patch panel com esse nome.";

  if (!racks.some((r) => r.id === dados.rackId && r.ativo !== false)) erros.rackId = "Selecione um rack ativo.";
  validarPosicaoRack(
    erros,
    dados,
    racks.find((rack) => rack.id === dados.rackId),
    [
      ...existentes.map((item) => ({ ...item, origem: "patch" as const })),
      ...switches.map((item) => ({ ...item, origem: "switch" as const })),
    ],
    idAtual,
    "patch",
  );

  if (!CATEGORIAS.includes(dados.categoria)) erros.categoria = "Selecione a categoria.";

  const erroFaixa = validarFaixaDePortas(dados.portasTotal);
  if (erroFaixa) erros.portasTotal = erroFaixa;
  else if (idAtual) {
    const erroReducao = erroDeReducao(dados.portasTotal, pontosPorPortaDoPatchPanel(pontos, idAtual));
    if (erroReducao) erros.portasTotal = erroReducao;
  }

  return erros;
}

// ------------------------------------------------------------------ pontos

function validarPortaEscolhida(
  erros: Erros,
  campo: string,
  porta: number,
  total: number,
  ocupacao: Map<number, PontoAdmin>,
  nomeEquipamento: string
) {
  if (!Number.isInteger(porta) || porta < 1) {
    erros[campo] = `Escolha a porta do ${nomeEquipamento}.`;
  } else if (porta > total) {
    erros[campo] = `${nomeEquipamento} tem apenas ${total} portas.`;
  } else {
    const ocupante = ocupacao.get(porta);
    if (ocupante) erros[campo] = `A porta ${porta} já está associada ao ponto ${ocupante.id}.`;
  }
}

// Valida o ponto inteiro. As chaves do resultado (id, local, categoria, status,
// switchId, portaSW, patchPanelId, portaPP) indicam em qual campo mostrar cada erro.
export function validarPonto(
  dados: PontoAdmin,
  modo: ModoDeSalvar,
  inventario: Inventario,
  locais: LocalRegistro[],
): Erros {
  const erros: Erros = {};
  const codigo = dados.id.trim();

  if (!codigo) erros.id = "Informe o código do ponto.";
  else if (!CODIGO_DE_PONTO.test(codigo)) erros.id = "Use apenas letras, números, ponto, hífen e sublinhado (sem espaços).";
  else if (modo === "criar" && inventario.pontos.some((p) => mesmoTexto(p.id, codigo))) {
    erros.id = "Já existe um ponto com esse código.";
  }

  if (!locais.some((l) => l.id === dados.localId && l.ativo !== false)) {
    erros.local = "Selecione um local ativo ou cadastre um local antes.";
  }
  if (!CATEGORIAS.includes(dados.categoria)) erros.categoria = "Selecione a categoria do cabo.";
  if (!STATUS_DE_PONTO.includes(dados.status)) erros.status = "Selecione o status.";

  // A porta do próprio ponto (ao editar) não conta como ocupada
  if (dados.switchId === null) {
    if (dados.portaSW !== null) erros.switchId = "Selecione um switch para a porta informada.";
  } else {
    const sw = inventario.switches.find((s) => s.id === dados.switchId);
    if (!sw || sw.ativo === false) erros.switchId = "Selecione um switch ativo.";
    else {
      validarPortaEscolhida(erros, "portaSW", dados.portaSW ?? 0, sw.portasTotal,
        pontosPorPortaDoSwitch(inventario.pontos, sw.id, codigo), "switch");
    }
  }

  if (dados.patchPanelId === null) {
    if (dados.portaPP !== null) erros.patchPanelId = "Selecione um patch panel para a porta informada.";
  } else {
    const pp = inventario.patchPanels.find((p) => p.id === dados.patchPanelId);
    if (!pp || pp.ativo === false) erros.patchPanelId = "Selecione um patch panel ativo.";
    else {
      validarPortaEscolhida(erros, "portaPP", dados.portaPP ?? 0, pp.portasTotal,
        pontosPorPortaDoPatchPanel(inventario.pontos, pp.id, codigo), "patch panel");
    }
  }

  return erros;
}

// -------------------------------------------------------- exclusões protegidas

export function erroAoExcluirSwitch(id: string, pontos: PontoAdmin[]): string | null {
  const quantidade = pontosPorPortaDoSwitch(pontos, id).size;
  return quantidade > 0
    ? `Não é possível excluir: há ${quantidade} ponto(s) de rede associado(s) a este switch.`
    : null;
}

export function erroAoExcluirPatchPanel(id: string, pontos: PontoAdmin[]): string | null {
  const quantidade = pontosPorPortaDoPatchPanel(pontos, id).size;
  return quantidade > 0
    ? `Não é possível excluir: há ${quantidade} ponto(s) de rede associado(s) a este patch panel.`
    : null;
}

// O histórico de certificação precisa ser preservado (no banco, a FK dos laudos também impede)
export function erroAoExcluirPonto(id: string, testes: import("./testesadmindata").TesteAdmin[]): string | null {
  const quantidade = quantidadeDeTestes(id, testes);
  return quantidade > 0
    ? `Não é possível excluir: este ponto tem ${quantidade} laudo(s) de certificação, e o histórico precisa ser preservado.`
    : null;
}