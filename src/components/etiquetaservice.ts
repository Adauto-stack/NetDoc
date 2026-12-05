export interface EtiquetaModelo {
  id: string;
  nome: string;
  larguraMm: number;
  alturaMm: number;
  criadoEm: string;
  atualizadoEm: string;
}

async function requisicao<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/etiquetas${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  let body: { data?: T; mensagem?: string };
  try {
    body = await response.json() as { data?: T; mensagem?: string };
  } catch {
    throw new Error(`A API de etiquetas retornou uma resposta inválida (${response.status}).`);
  }
  if (!response.ok) {
    throw new Error(body.mensagem ?? `Não foi possível concluir a operação (${response.status}).`);
  }
  if (body.data === undefined) throw new Error("A resposta não contém os dados esperados.");
  return body.data;
}

export function listarModelosEtiqueta() {
  return requisicao<EtiquetaModelo[]>("/modelos");
}

export function criarModeloEtiqueta(dados: Pick<EtiquetaModelo, "nome" | "larguraMm" | "alturaMm">) {
  return requisicao<EtiquetaModelo>("/modelos", {
    method: "POST",
    body: JSON.stringify(dados),
  });
}

export function editarModeloEtiqueta(
  id: string,
  dados: Pick<EtiquetaModelo, "nome" | "larguraMm" | "alturaMm">,
) {
  return requisicao<EtiquetaModelo>(`/modelos/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(dados),
  });
}

export function excluirModeloEtiqueta(id: string) {
  return requisicao<{ id: string }>(`/modelos/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
