import { useLayoutEffect, useState, type ReactNode } from "react";
import "./temaescuro.css";
import { TemaCtx, type Tema, type TemaContexto } from "./temacontexto";

const CHAVE = "netdoc:tema";

// 1) escolha salva pelo usuário; 2) senão, a preferência do sistema operacional
function temaInicial(): Tema {
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (salvo === "claro" || salvo === "escuro") return salvo;
  } catch {
    // sem armazenamento disponível: usa a preferência do sistema
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "escuro" : "claro";
}

export function TemaProvider({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<Tema>(temaInicial);

  // Aplica a classe "dark" na raiz ANTES da tela ser pintada (evita piscar)
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", tema === "escuro");
  }, [tema]);

  function alternar() {
    const novo: Tema = tema === "escuro" ? "claro" : "escuro";
    setTema(novo);
    try {
      localStorage.setItem(CHAVE, novo);
    } catch {
      // sem armazenamento: a troca vale só nesta sessão
    }
  }

  const valor: TemaContexto = { tema, alternar };
  return <TemaCtx.Provider value={valor}>{children}</TemaCtx.Provider>;
}