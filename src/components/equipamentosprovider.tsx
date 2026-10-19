import { useEffect, useState, type ReactNode } from "react";
import { EquipamentosCtx, type EquipamentosContexto } from "./equipamentoscontexto";
import { switchesIniciais, type SwitchAdmin, type DadosSwitch } from "./switchesadmindata";
import { patchPanelsIniciais, type PatchPanelAdmin, type DadosPatchPanel } from "./patchpanelsadmindata";
import { pontosIniciais, type PontoAdmin } from "./pontosadmindata";
import {
  erroAoExcluirPatchPanel,
  erroAoExcluirPonto,
  erroAoExcluirSwitch,
  falha,
  sucesso,
  validarPatchPanel,
  validarPonto,
  validarSwitch,
  type ModoDeSalvar,
  type Resultado,
} from "./equipamentosregra";

// Armazenamento TEMPORÁRIO no navegador, até existir o backend.
// Quando a API entrar, só este arquivo muda: as telas continuam usando o mesmo hook.
const CHAVE_SWITCHES = "netdoc:switches:v1";
const CHAVE_PATCH_PANELS = "netdoc:patchpanels:v1";
const CHAVE_PONTOS = "netdoc:pontos:v1";

function lerSalvo<T>(chave: string, padrao: T[]): T[] {
  try {
    const texto = localStorage.getItem(chave);
    if (!texto) return padrao;
    const dados: unknown = JSON.parse(texto);
    return Array.isArray(dados) ? (dados as T[]) : padrao;
  } catch {
    return padrao;
  }
}

function guardar<T>(chave: string, valor: T[]) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    // sem armazenamento disponível: segue só em memória
  }
}

export function EquipamentosProvider({ children }: { children: ReactNode }) {
  const [switches, setSwitches] = useState<SwitchAdmin[]>(() =>
    lerSalvo(CHAVE_SWITCHES, switchesIniciais)
  );
  const [patchPanels, setPatchPanels] = useState<PatchPanelAdmin[]>(() =>
    lerSalvo(CHAVE_PATCH_PANELS, patchPanelsIniciais)
  );
  const [pontos, setPontos] = useState<PontoAdmin[]>(() => lerSalvo(CHAVE_PONTOS, pontosIniciais));

  useEffect(() => guardar(CHAVE_SWITCHES, switches), [switches]);
  useEffect(() => guardar(CHAVE_PATCH_PANELS, patchPanels), [patchPanels]);
  useEffect(() => guardar(CHAVE_PONTOS, pontos), [pontos]);

  // ---------------------------------------------------------------- switches
  function salvarSwitch(dados: DadosSwitch, id?: string): Resultado {
    if (id && !switches.some((s) => s.id === id)) return falha({ geral: "Switch não encontrado." });

    const erros = validarSwitch(dados, id, switches, pontos);
    if (Object.keys(erros).length > 0) return falha(erros);

    const limpo: DadosSwitch = {
      ...dados,
      nome: dados.nome.trim(),
      modelo: dados.modelo.trim(),
      ip: dados.ip.trim(),
      uplink: dados.uplink.trim(),
    };

    setSwitches((atual) =>
      id
        ? atual.map((s) => (s.id === id ? { ...limpo, id } : s))
        : [...atual, { ...limpo, id: crypto.randomUUID() }]
    );
    return sucesso;
  }

  function excluirSwitch(id: string): Resultado {
    const erro = erroAoExcluirSwitch(id, pontos);
    if (erro) return falha({ geral: erro });

    setSwitches((atual) => atual.filter((s) => s.id !== id));
    return sucesso;
  }

  // ------------------------------------------------------------ patch panels
  function salvarPatchPanel(dados: DadosPatchPanel, id?: string): Resultado {
    if (id && !patchPanels.some((p) => p.id === id)) return falha({ geral: "Patch panel não encontrado." });

    const erros = validarPatchPanel(dados, id, patchPanels, pontos);
    if (Object.keys(erros).length > 0) return falha(erros);

    const limpo: DadosPatchPanel = { ...dados, nome: dados.nome.trim() };

    setPatchPanels((atual) =>
      id
        ? atual.map((p) => (p.id === id ? { ...limpo, id } : p))
        : [...atual, { ...limpo, id: crypto.randomUUID() }]
    );
    return sucesso;
  }

  function excluirPatchPanel(id: string): Resultado {
    const erro = erroAoExcluirPatchPanel(id, pontos);
    if (erro) return falha({ geral: erro });

    setPatchPanels((atual) => atual.filter((p) => p.id !== id));
    return sucesso;
  }

  // ------------------------------------------------------------------ pontos
  function salvarPonto(dados: PontoAdmin, modo: ModoDeSalvar): Resultado {
    const limpo: PontoAdmin = { ...dados, id: dados.id.trim() };

    if (modo === "editar" && !pontos.some((p) => p.id === limpo.id)) {
      return falha({ geral: "Ponto não encontrado." });
    }

    const erros = validarPonto(limpo, modo, { pontos, switches, patchPanels });
    if (Object.keys(erros).length > 0) return falha(erros);

    setPontos((atual) =>
      modo === "editar" ? atual.map((p) => (p.id === limpo.id ? limpo : p)) : [...atual, limpo]
    );
    return sucesso;
  }

  function excluirPonto(id: string): Resultado {
    if (!pontos.some((p) => p.id === id)) return falha({ geral: "Ponto não encontrado." });

    const erro = erroAoExcluirPonto(id);
    if (erro) return falha({ geral: erro });

    setPontos((atual) => atual.filter((p) => p.id !== id));
    return sucesso;
  }

  const valor: EquipamentosContexto = {
    switches,
    patchPanels,
    pontos,
    salvarSwitch,
    excluirSwitch,
    salvarPatchPanel,
    excluirPatchPanel,
    salvarPonto,
    excluirPonto,
  };

  return <EquipamentosCtx.Provider value={valor}>{children}</EquipamentosCtx.Provider>;
}