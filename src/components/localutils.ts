import type { LocalRegistro } from "./infraestruturaservice";

// Texto que aparece nas opções do campo de local (ex: "Sala Técnica (Bloco A)")
export function rotuloDoLocal(local: Pick<LocalRegistro, "nome" | "bloco">) {
  return `${local.nome} (${local.bloco})`;
}

// Procura um local cadastrado a partir do texto digitado ou selecionado.
// Retorna undefined se o texto não corresponder a nenhum local existente.
export function encontrarLocal(texto: string, locais: LocalRegistro[]): LocalRegistro | undefined {
  const busca = texto.trim().toLowerCase();
  if (!busca) return undefined;

  return locais.find(
    (local) =>
      rotuloDoLocal(local).toLowerCase() === busca ||
      local.nome.toLowerCase() === busca
  );
}

export function nomeDoLocal(localId: string | null, locais: LocalRegistro[] = []) {
  if (localId === null) return "Não Atribuído";
  const local = locais.find((l) => l.id === localId);
  return local ? rotuloDoLocal(local) : "—";
}