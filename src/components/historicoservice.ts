export interface AcaoHistorico {
  id: string;
  entidade: string;
  entidadeId: string;
  acao: "criar" | "editar" | "excluir" | "desativar" | "layout";
  descricao: string;
  usuarioNome: string;
  usuarioCargo: "administrador" | "gerente";
  criadoEm: string;
  expiraEm: string;
  desfeitoEm: string | null;
  podeDesfazer: boolean;
}

async function requisicao<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/historico${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const responseText = await response.text();
  let body: { data?: T; mensagem?: string };
  try {
    body = JSON.parse(responseText) as { data?: T; mensagem?: string };
  } catch {
    if (!response.ok) {
      throw new Error(`Não foi possível concluir a operação (${response.status}).`);
    }
    throw new Error(
      "A API do histórico retornou uma resposta que não é JSON. Verifique o encaminhamento /api do Vercel e se o backend foi implantado.",
    );
  }

  if (!response.ok) {
    throw new Error(body.mensagem ?? `Não foi possível concluir a operação (${response.status}).`);
  }
  if (body.data === undefined) throw new Error("A resposta do histórico não contém os dados esperados.");
  return body.data;
}

export function listarHistorico() {
  return requisicao<AcaoHistorico[]>("");
}

export function desfazerAcaoHistorico(id: string) {
  return requisicao<{ id: string; desfeito: true }>(`/${encodeURIComponent(id)}/desfazer`, { method: "POST" });
}
