import { useCallback, useEffect, useState, type ReactNode } from "react";
import { EquipamentosCtx, type EquipamentosContexto } from "./equipamentoscontexto";
import type { SwitchAdmin } from "./switchesadmindata";
import type { PatchPanelAdmin } from "./patchpanelsadmindata";
import type { PontoAdmin } from "./pontosadmindata";
import type { DispositivoRegistro, TesteCertificacaoRegistro } from "./infraestruturaservice";
import type { SwitchStatus } from "./switchdata";
import { STATUS_DE_PONTO } from "./pontosadmindata";
import {
  buscarTopologia,
  listarTestesCertificacao,
  excluirTesteCertificacao,
  excluirPatchPanelApi,
  excluirPontoApi,
  excluirSwitchApi,
  salvarPatchPanelApi,
  salvarPontoApi,
  salvarSwitchApi,
  salvarTesteCertificacao,
  type DadosTopologia,
  type LocalRegistro,
  type RackRegistro,
} from "./infraestruturaservice";
import {
  falha,
  sucesso,
  validarPatchPanel,
  validarPonto,
  validarSwitch,
  type ModoDeSalvar,
  type Resultado,
} from "./equipamentosregra";

function statusSwitch(valor: string): SwitchStatus {
  if (valor === "Online" || valor === "Manutenção" || valor === "Offline") return valor;
  throw new Error(`Status de switch não reconhecido: ${valor}`);
}

function statusPonto(valor: string): PontoAdmin["status"] {
  if (STATUS_DE_PONTO.includes(valor as PontoAdmin["status"])) return valor as PontoAdmin["status"];
  throw new Error(`Status de ponto de rede não reconhecido: ${valor}`);
}

function mapearDados(dados: DadosTopologia) {
  return {
    locais: dados.locais,
    racks: dados.racks,
    dispositivos: dados.dispositivos,
    switches: dados.switches.map((item): SwitchAdmin => ({
      id: item.id,
      nome: item.nome,
      modelo: item.modelo,
      rackId: item.rackId,
      rackPosicaoU: item.rackPosicaoU,
      alturaU: item.alturaU,
      ip: item.ip,
      uplink: item.uplink,
      portasTotal: item.portasTotal,
      status: statusSwitch(item.status),
      ativo: item.ativo,
    })),
    patchPanels: dados.patchPanels.map((item): PatchPanelAdmin => ({
      id: item.id,
      nome: item.nome,
      rackId: item.rackId,
      rackPosicaoU: item.rackPosicaoU,
      alturaU: item.alturaU,
      portasTotal: item.portasTotal,
      categoria: item.categoria,
      ativo: item.ativo,
    })),
    pontos: dados.pontos.map((item): PontoAdmin => ({
      id: item.nome,
      dbId: item.id,
      localId: item.localId,
      patchPanelId: item.patchPanelId,
      portaPP: item.portaPP,
      switchId: item.switchId,
      portaSW: item.portaSW,
      categoria: item.categoria,
      status: statusPonto(item.status),
      ativo: item.ativo,
    })),
  };
}

function mensagemErro(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function EquipamentosProvider({ children }: { children: ReactNode }) {
  const [locais, setLocais] = useState<LocalRegistro[]>([]);
  const [racks, setRacks] = useState<RackRegistro[]>([]);
  const [dispositivos, setDispositivos] = useState<DispositivoRegistro[]>([]);
  const [switches, setSwitches] = useState<SwitchAdmin[]>([]);
  const [patchPanels, setPatchPanels] = useState<PatchPanelAdmin[]>([]);
  const [pontos, setPontos] = useState<PontoAdmin[]>([]);
  const [testes, setTestes] = useState<TesteCertificacaoRegistro[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState<string | null>(null);

  const aplicarDados = useCallback((resposta: DadosTopologia) => {
    const dados = mapearDados(resposta);
    setLocais(dados.locais);
    setRacks(dados.racks);
    setDispositivos(dados.dispositivos);
    setSwitches(dados.switches);
    setPatchPanels(dados.patchPanels);
    setPontos(dados.pontos);
    setErroCarregamento(null);
  }, []);

  const recarregar = useCallback(async () => {
    try {
      const [topologia, listaTestes] = await Promise.all([buscarTopologia(), listarTestesCertificacao()]);
      aplicarDados(topologia);
      setTestes(listaTestes);
    } catch (error) {
      const mensagem = mensagemErro(error, "Não foi possível carregar os dados do inventário.");
      setErroCarregamento(mensagem);
      throw new Error(mensagem, { cause: error });
    } finally {
      setCarregando(false);
    }
  }, [aplicarDados]);

  useEffect(() => {
    Promise.all([buscarTopologia(), listarTestesCertificacao()])
      .then(([topologia, listaTestes]) => {
        aplicarDados(topologia);
        setTestes(listaTestes);
      })
      .catch((error: unknown) => {
        setErroCarregamento(mensagemErro(error, "Não foi possível carregar os dados do inventário."));
      })
      .finally(() => setCarregando(false));
  }, [aplicarDados]);

  async function salvarSwitch(dados: Parameters<EquipamentosContexto["salvarSwitch"]>[0], id?: string): Promise<Resultado> {
    const erros = validarSwitch(dados, id, switches, patchPanels, pontos, racks);
    if (Object.keys(erros).length > 0) return falha(erros);
    try {
      await salvarSwitchApi({ ...dados, nome: dados.nome.trim(), modelo: dados.modelo.trim(), ip: dados.ip.trim(), uplink: dados.uplink.trim() }, id);
      await recarregar();
      return sucesso;
    } catch (error) {
      return falha({ geral: mensagemErro(error, "Não foi possível salvar o switch.") });
    }
  }

  async function excluirSwitch(id: string): Promise<Resultado> {
    try {
      await excluirSwitchApi(id);
      await recarregar();
      return sucesso;
    } catch (error) {
      return falha({ geral: mensagemErro(error, "Não foi possível excluir o switch.") });
    }
  }

  async function salvarPatchPanel(dados: Parameters<EquipamentosContexto["salvarPatchPanel"]>[0], id?: string): Promise<Resultado> {
    const erros = validarPatchPanel(dados, id, patchPanels, switches, pontos, racks);
    if (Object.keys(erros).length > 0) return falha(erros);
    try {
      await salvarPatchPanelApi({ ...dados, nome: dados.nome.trim() }, id);
      await recarregar();
      return sucesso;
    } catch (error) {
      return falha({ geral: mensagemErro(error, "Não foi possível salvar o patch panel.") });
    }
  }

  async function excluirPatchPanel(id: string): Promise<Resultado> {
    try {
      await excluirPatchPanelApi(id);
      await recarregar();
      return sucesso;
    } catch (error) {
      return falha({ geral: mensagemErro(error, "Não foi possível excluir o patch panel.") });
    }
  }

  async function salvarPonto(dados: PontoAdmin, modo: ModoDeSalvar): Promise<Resultado> {
    const erros = validarPonto(dados, modo, { locais, racks, pontos, switches, patchPanels }, locais);
    if (Object.keys(erros).length > 0) return falha(erros);
    const atual = modo === "editar" ? pontos.find((ponto) => ponto.id === dados.id) : undefined;
    try {
      await salvarPontoApi({
        nome: dados.id.trim(),
        localId: dados.localId,
        patchPanelId: dados.patchPanelId,
        portaPP: dados.portaPP,
        switchId: dados.switchId,
        portaSW: dados.portaSW,
        categoria: dados.categoria,
        status: dados.status,
      }, atual?.dbId);
      await recarregar();
      return sucesso;
    } catch (error) {
      return falha({ geral: mensagemErro(error, "Não foi possível salvar o ponto de rede.") });
    }
  }

  async function excluirPonto(id: string): Promise<Resultado> {
    const ponto = pontos.find((item) => item.id === id);
    if (!ponto?.dbId) return falha({ geral: "Ponto de rede não encontrado no banco de dados." });
    try {
      await excluirPontoApi(ponto.dbId);
      await recarregar();
      return sucesso;
    } catch (error) {
      return falha({ geral: mensagemErro(error, "Não foi possível excluir o ponto de rede.") });
    }
  }

  async function salvarTeste(
    dados: Omit<TesteCertificacaoRegistro, "local" | "andar">,
    id?: string,
  ): Promise<Resultado> {
    try {
      await salvarTesteCertificacao(dados, id);
      await recarregar();
      return sucesso;
    } catch (error) {
      return falha({ geral: mensagemErro(error, "Não foi possível salvar o teste de certificação.") });
    }
  }

  async function excluirTeste(id: string): Promise<Resultado> {
    try {
      await excluirTesteCertificacao(id);
      await recarregar();
      return sucesso;
    } catch (error) {
      return falha({ geral: mensagemErro(error, "Não foi possível excluir o teste de certificação.") });
    }
  }

  const valor: EquipamentosContexto = {
    locais,
    racks,
    dispositivos,
    switches,
    patchPanels,
    pontos,
    testes,
    carregando,
    erroCarregamento,
    recarregar,
    salvarSwitch,
    excluirSwitch,
    salvarPatchPanel,
    excluirPatchPanel,
    salvarPonto,
    excluirPonto,
    salvarTeste,
    excluirTeste,
  };

  return <EquipamentosCtx.Provider value={valor}>{children}</EquipamentosCtx.Provider>;
}
