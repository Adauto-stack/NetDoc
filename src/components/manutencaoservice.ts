export type TipoAlvoManutencao = "rack" | "switch" | "patch_panel" | "dispositivo" | "ponto_rede";
export type StatusOcorrencia = "ocorrencia" | "em_andamento" | "resolvido";
export type PrioridadeOcorrencia = "alta" | "media" | "baixa";
export type ClassificacaoOcorrencia = "manutencao" | "risco" | "emergencia";

export interface MotivoManutencao {
  codigo: string;
  grupo: string;
  descricao: string;
}

export interface AtivoManutencao {
  tipo: TipoAlvoManutencao;
  id: string;
  nome: string;
  subtipo: string | null;
  local: string;
  andar: string | null;
  detalhe: string | null;
}

export interface ResponsavelManutencao {
  id: string;
  nome: string;
  cargo: "administrador" | "gerente";
}

export interface OcorrenciaManutencao {
  id: string;
  codigo: string;
  tipoAlvo: TipoAlvoManutencao;
  alvoId: string;
  alvoNome: string;
  localId: string | null;
  localNome: string;
  andar: string | null;
  motivoCodigo: string;
  motivo: string;
  outroMotivo: string | null;
  descricao: string;
  prioridade: PrioridadeOcorrencia;
  classificacao: ClassificacaoOcorrencia;
  status: StatusOcorrencia;
  origem: "manual" | "temperatura";
  criadoPorNome: string;
  criadoPorCargo: string;
  criadoEm: string;
  responsavelId: string | null;
  responsavelNome: string | null;
  inicioEm: string | null;
  resolvidoPorNome: string | null;
  solucao: string | null;
  resolvidoEm: string | null;
}

export interface CatalogoManutencao {
  motivos: Record<string, MotivoManutencao[]>;
}

async function requisicao<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/manutencao${path}`, {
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
  const body: { data?: T } = await response.json();
  if (body.data === undefined) throw new Error("A resposta do servidor não contém os dados esperados.");
  return body.data;
}

export function listarOcorrencias() {
  return requisicao<OcorrenciaManutencao[]>("");
}

export function listarAtivosManutencao() {
  return requisicao<AtivoManutencao[]>("/ativos");
}

export function listarResponsaveisManutencao() {
  return requisicao<ResponsavelManutencao[]>("/responsaveis");
}

export function obterCatalogoManutencao() {
  return requisicao<CatalogoManutencao>("/catalogo");
}

export function criarOcorrenciaManutencao(dados: {
  tipoAlvo: TipoAlvoManutencao;
  alvoId: string;
  motivoCodigo: string;
  outroMotivo: string;
  descricao: string;
  prioridade: PrioridadeOcorrencia;
  classificacao: ClassificacaoOcorrencia;
}) {
  return requisicao<{ id: string; codigo: string }>("", { method: "POST", body: JSON.stringify(dados) });
}

export function iniciarOcorrenciaManutencao(id: string, responsavelId: string, inicioEm: string) {
  return requisicao<{ id: string }>(`/${encodeURIComponent(id)}/iniciar`, {
    method: "PATCH",
    body: JSON.stringify({ responsavelId, inicioEm }),
  });
}

export function resolverOcorrenciaManutencao(id: string, solucao: string, resolvidoEm: string) {
  return requisicao<{ id: string }>(`/${encodeURIComponent(id)}/resolver`, {
    method: "PATCH",
    body: JSON.stringify({ solucao, resolvidoEm }),
  });
}
