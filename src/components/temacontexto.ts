import { createContext, useContext } from "react";

export type Tema = "claro" | "escuro";

export interface TemaContexto {
  tema: Tema;
  alternar: () => void;
}

export const TemaCtx = createContext<TemaContexto | null>(null);

export function useTema(): TemaContexto {
  const contexto = useContext(TemaCtx);
  if (!contexto) throw new Error("useTema precisa estar dentro de <TemaProvider>.");
  return contexto;
}