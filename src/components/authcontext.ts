import { createContext } from "react";

export type Cargo = "administrador" | "gerente" | "visualizador";

export const ROTULOS_CARGO: Record<Cargo, string> = {
  administrador: "Administrador da Rede",
  gerente: "Técnico da Rede",
  visualizador: "Visualizador",
};

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  cargo: Cargo;
}

export interface ContaLembrada {
  nome: string;
  email: string;
  ultimaAtividade: number;
}

export interface AuthContextValue {
  usuario: Usuario | null;
  contaLembrada: ContaLembrada | null;
  carregando: boolean;
  erroSessao: string | null;
  iniciarLogin: (email: string, senha: string) => Promise<void>;
  iniciarCadastro: (dados: { nome: string; email: string; senha: string; confirmarSenha: string }) => Promise<void>;
  solicitarRecuperacao: (email: string) => Promise<void>;
  redefinirSenha: (email: string, codigo: string, senha: string, confirmarSenha: string) => Promise<void>;
  verificarCodigo: (email: string, codigo: string, modo: "login" | "cadastro") => Promise<void>;
  sair: () => Promise<void>;
  limparContaLembrada: () => void;
  atualizarUsuario: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
