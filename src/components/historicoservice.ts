export interface AcaoHistorico {
  id: string;
  entidade: string;
  entidadeId: string;
  acao: "criar" | "editar" | "excluir" | "desativar" | "layout";
  descricao: string;
  usuarioNome: string;
  usuarioCargo: "administrador" | "gerente";
  criadoEm: string;
  desfeitoEm: string | null;
  podeDesfazer: boolean;
}

async function requisicao<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/historico${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    let message = `Não foi possível concluir a operação (${response.status}).`;
    try {
      const body: { mensagem?: string } = await response.json();
      if (body.mensagem) message = body.mensagem;
    } catch {
      // Use explicit HTTP error if the response isn't JSON.
    }
    throw new Error(message);
  }
  const body: { data?: T } = await response.json();
  if (body.data === undefined) throw new Error("A resposta do histórico não contém os dados esperados.");
  return body.data;
}

export function listarHistorico() {
  return requisicao<AcaoHistorico[]>("/");
}

export function desfazerAcaoHistorico(id: string) {
  return requisicao<{ id: string; desfeito: true }>(`/${encodeURIComponent(id)}/desfazer`, { method: "POST" });
}
