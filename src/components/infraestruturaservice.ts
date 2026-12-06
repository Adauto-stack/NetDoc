import type { CaboRegistro, DadosCabo } from "./cabeamentodata";

export interface LocalRegistro {
  id: string;
  nome: string;
  andar: "Andar 1" | "Andar 2";
  descricao: string | null;
  ativo?: boolean;
}

export interface RackRegistro {
  id: string;
  nome: string;
  localId: string | null;
  tamanhoU: number;
  temperatura: number | string | null;
  localNome?: string | null;
  localAndar?: string | null;
  ativo?: boolean;
}

export interface EquipamentoTopologia {
  id: string;
  nome: string;
  rackId: string;
  localId: string | null;
  rackPosicaoU: number | null;
  alturaU: number;
  ativo?: boolean;
}

export interface SwitchTopologia extends EquipamentoTopologia {
  modelo: string;
  ip: string;
  uplink: string;
  status: string;
  ativo?: boolean;
  portasTotal: number;
}

export interface PatchPanelTopologia extends EquipamentoTopologia {
  portasTotal: number;
  categoria: string;
  ativo?: boolean;
}

export interface PontoTopologia {
  id: string;
  nome: string;
  localId: string | null;
  patchPanelId: string | null;
  portaPP: number | null;
  switchId: string | null;
  portaSW: number | null;
  categoria: string;
  status: string;
  ativo?: boolean;
}

export interface DispositivoRegistro {
  id: string;
  identificacao: string;
  categoria: "final" | "rede";
  tipo: string;
  localId: string | null;
  rackId: string | null;
  rackNome: string | null;
  rackPosicaoU: number | null;
  alturaU: number;
  pontoId: string | null;
  pontoNome: string | null;
  switchNome: string | null;
  portaSW: number | null;
  status: string;
  ativo?: boolean;
}

export interface PosicaoTopologia {
  x: number;
  y: number;
}

export type PosicoesTopologia = Record<string, PosicaoTopologia>;

export interface DadosTopologia {
  locais: LocalRegistro[];
  racks: RackRegistro[];
  switches: SwitchTopologia[];
  patchPanels: PatchPanelTopologia[];
  pontos: PontoTopologia[];
  dispositivos: DispositivoRegistro[];
}

export interface TesteCertificacaoRegistro {
  id: string;
  pontoId: string;
  norma: string;
  next: number;
  atenuacao: number;
  data: string;
  tecnico: string;
  resultado: "PASS" | "FAIL";
  local: string;
  andar: string;
}

async function requisicao<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let mensagem = `Falha na comunicação com o servidor (${response.status}).`;
    try {
      const body: { mensagem?: string } = await response.json();
      if (body.mensagem) mensagem = body.mensagem;
    } catch {
      // Respostas sem JSON mantêm a mensagem HTTP explícita.
    }
    throw new Error(mensagem);
  }

  if (response.status === 204) return undefined as T;
  const body: { data?: T } = await response.json();
  if (body.data === undefined) throw new Error("A resposta do servidor não contém os dados esperados.");
  return body.data;
}

export function listarLocais() {
  return requisicao<LocalRegistro[]>("/locais");
}

export function buscarLocal(id: string) {
  return requisicao<LocalRegistro>(`/locais/${encodeURIComponent(id)}`);
}

export function salvarLocal(dados: Omit<LocalRegistro, "id">, id?: string) {
  return requisicao<LocalRegistro>(id ? `/locais/${encodeURIComponent(id)}` : "/locais", {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(dados),
  });
}

export function excluirLocal(id: string) {
  return requisicao<void>(`/locais/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function listarRacks() {
  return requisicao<RackRegistro[]>("/racks");
}

export function buscarRack(id: string) {
  return requisicao<RackRegistro>(`/racks/${encodeURIComponent(id)}`);
}

export function salvarRack(dados: Omit<RackRegistro, "id" | "localNome" | "localAndar">, id?: string) {
  return requisicao<RackRegistro>(id ? `/racks/${encodeURIComponent(id)}` : "/racks", {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(dados),
  });
}

export function excluirRack(id: string) {
  return requisicao<void>(`/racks/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function buscarTopologia() {
  return requisicao<DadosTopologia>("/topologia");
}

export function buscarPosicoesTopologia() {
  return requisicao<PosicoesTopologia>("/topologia/layout");
}

export function salvarPosicoesTopologia(posicoes: PosicoesTopologia) {
  return requisicao<PosicoesTopologia>("/topologia/layout", {
    method: "PUT",
    body: JSON.stringify({ posicoes }),
  });
}

export function listarDispositivos() {
  return requisicao<DispositivoRegistro[]>("/dispositivos");
}

export function salvarDispositivo(
  dados: Omit<DispositivoRegistro, "id" | "rackNome" | "pontoNome" | "switchNome" | "portaSW">,
  id?: string,
) {
  return requisicao<DispositivoRegistro>(
    id ? `/dispositivos/${encodeURIComponent(id)}` : "/dispositivos",
    {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(dados),
    },
  );
}

export function excluirDispositivo(id: string) {
  return requisicao<void>(`/dispositivos/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function listarSwitches() {
  return requisicao<Array<Omit<SwitchTopologia, "localId">>>("/switches");
}

export function salvarSwitchApi<T>(dados: T, id?: string) {
  return requisicao<Omit<SwitchTopologia, "localId">>(
    id ? `/switches/${encodeURIComponent(id)}` : "/switches",
    { method: id ? "PUT" : "POST", body: JSON.stringify(dados) },
  );
}

export function excluirSwitchApi(id: string) {
  return requisicao<void>(`/switches/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function listarPatchPanels() {
  return requisicao<Array<Omit<PatchPanelTopologia, "localId">>>("/patch-panels");
}

export function salvarPatchPanelApi<T>(dados: T, id?: string) {
  return requisicao<Omit<PatchPanelTopologia, "localId">>(
    id ? `/patch-panels/${encodeURIComponent(id)}` : "/patch-panels",
    { method: id ? "PUT" : "POST", body: JSON.stringify(dados) },
  );
}

export function excluirPatchPanelApi(id: string) {
  return requisicao<void>(`/patch-panels/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function listarPontos() {
  return requisicao<Array<PontoTopologia & { id: string }>>("/pontos");
}

export function salvarPontoApi(dados: Omit<PontoTopologia, "id"> & { nome: string }, dbId?: string) {
  return requisicao<PontoTopologia & { id: string }>(
    dbId ? `/pontos/${encodeURIComponent(dbId)}` : "/pontos",
    { method: dbId ? "PUT" : "POST", body: JSON.stringify(dados) },
  );
}

export function excluirPontoApi(dbId: string) {
  return requisicao<void>(`/pontos/${encodeURIComponent(dbId)}`, { method: "DELETE" });
}

export function listarCabos() {
  return requisicao<CaboRegistro[]>("/cabeamento");
}

export function salvarCaboApi(dados: DadosCabo, id?: string) {
  return requisicao<CaboRegistro>(
    id ? `/cabeamento/${encodeURIComponent(id)}` : "/cabeamento",
    { method: id ? "PUT" : "POST", body: JSON.stringify(dados) },
  );
}

export function excluirCaboApi(id: string) {
  return requisicao<void>(`/cabeamento/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function listarTestesCertificacao() {
  return requisicao<TesteCertificacaoRegistro[]>("/testes");
}

export function salvarTesteCertificacao(
  dados: Omit<TesteCertificacaoRegistro, "local" | "andar">,
  id?: string,
) {
  return requisicao<TesteCertificacaoRegistro>(
    id ? `/testes/${encodeURIComponent(id)}` : "/testes",
    {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(dados),
    },
  );
}

export function excluirTesteCertificacao(id: string) {
  return requisicao<void>(`/testes/${encodeURIComponent(id)}`, { method: "DELETE" });
}
