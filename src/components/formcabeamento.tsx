import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEquipamentos } from "./equipamentoscontexto";
import type {
  CaboRegistro,
  DadosCabo,
  MeioCabo,
  TipoCabo,
  TipoExtremidadeCabo,
} from "./cabeamentodata";
import type { Status } from "./statusbadge";

const CATEGORIAS = ["Cat5e", "Cat6", "Cat6A"];
const TIPOS_FIBRA = ["OM1", "OM2", "OM3", "OM4", "OM5", "OS1", "OS2"];
const STATUS: Status[] = ["Ativo", "Inativo", "Defeito", "Reservado"];
const CLASSE_CAMPO = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

interface FormularioCabo {
  codigo: string;
  tipo: TipoCabo;
  comprimentoM: string;
  status: Status;
  localOrigemId: string;
  rackOrigemId: string;
  rackDestinoId: string;
  rackId: string;
  patchPanelId: string;
  portaPatchPanel: string;
  pontoRedeId: string;
  meio: MeioCabo;
  categoria: string;
  tipoFibra: string;
  quantidadeFibras: string;
  terminacaoOrigem: string;
  terminacaoDestino: string;
  origemTipo: TipoExtremidadeCabo;
  origemId: string;
  origemPorta: string;
  origemDescricao: string;
  destinoTipo: TipoExtremidadeCabo;
  destinoId: string;
  destinoPorta: string;
  destinoDescricao: string;
}

function proximoCodigo(tipo: TipoCabo, cabos: CaboRegistro[]) {
  const prefixo = tipo === "horizontal" ? "CH" : tipo === "backbone" ? "CB" : "PC";
  const maior = cabos.reduce((maximo, cabo) => {
    const correspondencia = cabo.codigo.match(new RegExp(`^${prefixo}-(\\d+)$`, "i"));
    return correspondencia ? Math.max(maximo, Number(correspondencia[1])) : maximo;
  }, 0);
  return `${prefixo}-${String(maior + 1).padStart(3, "0")}`;
}

function formularioVazio(tipo: TipoCabo, cabos: CaboRegistro[]): FormularioCabo {
  return {
    codigo: proximoCodigo(tipo, cabos),
    tipo,
    comprimentoM: "",
    status: "Ativo",
    localOrigemId: "",
    rackOrigemId: "",
    rackDestinoId: "",
    rackId: "",
    patchPanelId: "",
    portaPatchPanel: "",
    pontoRedeId: "",
    meio: "cobre",
    categoria: "Cat6",
    tipoFibra: "",
    quantidadeFibras: "",
    terminacaoOrigem: "",
    terminacaoDestino: "",
    origemTipo: "patch_panel",
    origemId: "",
    origemPorta: "",
    origemDescricao: "",
    destinoTipo: "switch",
    destinoId: "",
    destinoPorta: "",
    destinoDescricao: "",
  };
}

function formularioDeRegistro(cabo: CaboRegistro): FormularioCabo {
  const base = formularioVazio(cabo.tipo, []);
  return {
    ...base,
    codigo: cabo.codigo,
    comprimentoM: String(cabo.comprimentoM),
    status: cabo.status as Status,
    localOrigemId: cabo.localOrigemId ?? "",
    rackOrigemId: cabo.rackOrigemId ?? "",
    rackDestinoId: cabo.rackDestinoId ?? "",
    rackId: cabo.rackId ?? "",
    patchPanelId: cabo.patchPanelId ?? "",
    portaPatchPanel: cabo.portaPatchPanel == null ? "" : String(cabo.portaPatchPanel),
    pontoRedeId: cabo.pontoRedeId ?? "",
    meio: cabo.meio ?? "cobre",
    categoria: cabo.categoria ?? "",
    tipoFibra: cabo.tipoFibra ?? "",
    quantidadeFibras: cabo.quantidadeFibras == null ? "" : String(cabo.quantidadeFibras),
    terminacaoOrigem: cabo.terminacaoOrigem ?? "",
    terminacaoDestino: cabo.terminacaoDestino ?? "",
    origemTipo: cabo.origem?.tipo ?? "patch_panel",
    origemId: cabo.origem?.id ?? "",
    origemPorta: cabo.origem?.porta == null ? "" : String(cabo.origem.porta),
    origemDescricao: cabo.origem?.descricao ?? "",
    destinoTipo: cabo.destino?.tipo ?? "switch",
    destinoId: cabo.destino?.id ?? "",
    destinoPorta: cabo.destino?.porta == null ? "" : String(cabo.destino.porta),
    destinoDescricao: cabo.destino?.descricao ?? "",
  };
}

function SelectCampo({
  id,
  label,
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="space-y-1.5 text-sm">
      <span>{label}</span>
      <select id={id} className={CLASSE_CAMPO} value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
    </label>
  );
}

interface FormCaboProps {
  cabos: CaboRegistro[];
  inicial?: CaboRegistro;
  aoCancelar: () => void;
  aoSalvar: (dados: DadosCabo, id?: string) => Promise<void>;
}

export default function FormCabo({ cabos, inicial, aoCancelar, aoSalvar }: FormCaboProps) {
  const { locais, racks, switches, patchPanels, pontos, dispositivos } = useEquipamentos();
  const [form, setForm] = useState(() => inicial ? formularioDeRegistro(inicial) : formularioVazio("horizontal", cabos));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const patchPanelsDoRack = patchPanels.filter((item) =>
    item.rackId === form.rackDestinoId &&
    (item.ativo !== false || item.id === form.patchPanelId),
  );
  const rackHorizontal = racks.find((item) => item.id === form.rackDestinoId);

  function alterar<K extends keyof FormularioCabo>(campo: K, valor: FormularioCabo[K]) {
    setForm((atual) => ({ ...atual, [campo]: valor }));
  }

  function alterarTipo(tipo: TipoCabo) {
    setForm(formularioVazio(tipo, cabos));
  }

  function ocupado(tipo: TipoExtremidadeCabo, id: string, porta: number) {
    return cabos.some((cabo) => {
      if (cabo.id === inicial?.id) return false;
      return [cabo.origem, cabo.destino].some((extremidade) =>
        extremidade?.tipo === tipo && extremidade.id === id && extremidade.porta === porta,
      );
    });
  }

  function opcoesExtremidade(tipo: TipoExtremidadeCabo) {
    if (tipo === "patch_panel") {
      return patchPanels.filter((item) => item.ativo !== false).map((item) => ({
        id: item.id,
        label: `${item.nome} · ${racks.find((rack) => rack.id === item.rackId)?.nome ?? "Rack não informado"}`,
      }));
    }
    if (tipo === "switch") {
      return switches.filter((item) => item.ativo !== false).map((item) => ({
        id: item.id,
        label: `${item.nome} · ${item.modelo}`,
      }));
    }
    if (tipo === "dispositivo") {
      return dispositivos.filter((item) => item.ativo !== false).map((item) => ({
        id: item.id,
        label: `${item.identificacao} · ${item.tipo}`,
      }));
    }
    return pontos.filter((item) => item.ativo !== false).map((item) => ({
      id: item.dbId ?? "",
      label: item.id,
    })).filter((item) => item.id);
  }

  function totalPortas(tipo: TipoExtremidadeCabo, id: string) {
    if (tipo === "patch_panel") return patchPanels.find((item) => item.id === id)?.portasTotal ?? 0;
    if (tipo === "switch") return switches.find((item) => item.id === id)?.portasTotal ?? 0;
    return 0;
  }

  function endpointFields(lado: "origem" | "destino") {
    const prefixo = lado === "origem" ? "origem" : "destino";
    const tipoCampo = `${prefixo}Tipo` as const;
    const idCampo = `${prefixo}Id` as const;
    const portaCampo = `${prefixo}Porta` as const;
    const descricaoCampo = `${prefixo}Descricao` as const;
    const tipo = form[tipoCampo];
    const id = form[idCampo];
    const total = totalPortas(tipo, id);
    const equipamentos = opcoesExtremidade(tipo);

    return (
      <div className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
        <p className="text-sm font-semibold sm:col-span-2">{lado === "origem" ? "Origem" : "Destino"}</p>
        <SelectCampo
          id={`${prefixo}-tipo`}
          label="Tipo de extremidade"
          value={tipo}
          onChange={(valor) => {
            alterar(tipoCampo, valor as TipoExtremidadeCabo);
            alterar(idCampo, "");
            alterar(portaCampo, "");
            alterar(descricaoCampo, "");
          }}
        >
          <option value="patch_panel">Patch Panel</option>
          <option value="switch">Switch</option>
          <option value="dispositivo">Dispositivo</option>
          <option value="ponto">Ponto de Rede</option>
          <option value="outro">Outro (identificação manual)</option>
        </SelectCampo>

        {tipo === "outro" ? (
          <label className="space-y-1.5 text-sm">
            <span>Identificação da extremidade</span>
            <Input
              value={form[descricaoCampo]}
              maxLength={160}
              onChange={(event) => alterar(descricaoCampo, event.target.value)}
              placeholder="Ex.: tomada da bancada 2"
            />
          </label>
        ) : (
          <>
            <SelectCampo
              id={`${prefixo}-registro`}
              label={tipo === "ponto" ? "Ponto de Rede" : tipo === "dispositivo" ? "Dispositivo" : tipo === "switch" ? "Switch" : "Patch Panel"}
              value={id}
              onChange={(valor) => {
                alterar(idCampo, valor);
                alterar(portaCampo, "");
              }}
            >
              <option value="">Selecione</option>
              {equipamentos.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </SelectCampo>
            {(tipo === "patch_panel" || tipo === "switch") && id && (
              <SelectCampo
                id={`${prefixo}-porta`}
                label="Porta"
                value={form[portaCampo]}
                onChange={(valor) => alterar(portaCampo, valor)}
              >
                <option value="">Selecione uma porta</option>
                {Array.from({ length: total }, (_, index) => index + 1).map((porta) => {
                  const desabilitada = ocupado(tipo, id, porta);
                  return (
                    <option key={porta} value={porta} disabled={desabilitada}>
                      Porta {porta}{desabilitada ? " · já associada" : ""}
                    </option>
                  );
                })}
              </SelectCampo>
            )}
          </>
        )}
      </div>
    );
  }

  function endpointPayload(lado: "origem" | "destino") {
    const prefixo = lado === "origem" ? "origem" : "destino";
    const tipo = form[`${prefixo}Tipo` as const];
    const id = form[`${prefixo}Id` as const];
    return {
      tipo,
      id: tipo === "outro" ? null : id || null,
      porta: tipo === "patch_panel" || tipo === "switch"
        ? Number(form[`${prefixo}Porta` as const]) || null
        : null,
      descricao: tipo === "outro" ? form[`${prefixo}Descricao` as const].trim() : null,
    };
  }

  async function enviar(event: FormEvent) {
    event.preventDefault();
    setErro(null);
    const dados: DadosCabo = {
      codigo: form.codigo.trim(),
      tipo: form.tipo,
      comprimentoM: Number(form.comprimentoM),
      status: form.status,
      localOrigemId: form.tipo === "horizontal" ? form.localOrigemId || null : null,
      rackOrigemId: form.tipo === "backbone" ? form.rackOrigemId || null : null,
      rackDestinoId: form.tipo !== "patch_cord" ? form.rackDestinoId || null : null,
      rackId: form.tipo === "patch_cord" ? form.rackId || null : null,
      patchPanelId: form.tipo === "horizontal" ? form.patchPanelId || null : null,
      portaPatchPanel: form.tipo === "horizontal" ? Number(form.portaPatchPanel) || null : null,
      pontoRedeId: form.tipo === "horizontal" ? form.pontoRedeId || null : null,
      meio: form.tipo === "horizontal" ? null : form.meio,
      categoria: form.meio === "cobre" ? form.categoria || null : null,
      tipoFibra: form.meio === "fibra_optica" ? form.tipoFibra || null : null,
      quantidadeFibras: form.tipo === "backbone" && form.meio === "fibra_optica"
        ? Number(form.quantidadeFibras) || null
        : null,
      terminacaoOrigem: form.tipo === "backbone" ? form.terminacaoOrigem.trim() || null : null,
      terminacaoDestino: form.tipo === "backbone" ? form.terminacaoDestino.trim() || null : null,
      origem: form.tipo === "patch_cord" ? endpointPayload("origem") : null,
      destino: form.tipo === "patch_cord" ? endpointPayload("destino") : null,
    };
    setSalvando(true);
    try {
      await aoSalvar(dados, inicial?.id);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível salvar o cabeamento.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-5 rounded-xl border border-blue-900/30 bg-slate-950/40 p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectCampo
          id="tipo-cabo"
          label="Tipo de cabeamento"
          value={form.tipo}
          onChange={(valor) => alterarTipo(valor as TipoCabo)}
        >
          <option value="horizontal">Cabeamento horizontal</option>
          <option value="backbone">Cabeamento vertical (Backbone)</option>
          <option value="patch_cord">Patch Cord</option>
        </SelectCampo>
        <label className="space-y-1.5 text-sm">
          <span>Identificação</span>
          <Input value={form.codigo} maxLength={80} onChange={(event) => alterar("codigo", event.target.value)} placeholder="Ex.: CH-001" />
        </label>
        <label className="space-y-1.5 text-sm">
          <span>Comprimento (m)</span>
          <Input type="number" min="0.01" max="999999.99" step="0.01" value={form.comprimentoM} onChange={(event) => alterar("comprimentoM", event.target.value)} />
        </label>
        <SelectCampo id="status-cabo" label="Status" value={form.status} onChange={(valor) => alterar("status", valor as Status)}>
          {STATUS.map((status) => <option key={status} value={status}>{status}</option>)}
        </SelectCampo>
      </div>

      {form.tipo === "horizontal" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectCampo id="local-origem" label="Local de origem" value={form.localOrigemId} onChange={(valor) => {
            alterar("localOrigemId", valor);
            alterar("pontoRedeId", "");
          }}>
            <option value="">Selecione o local</option>
            {locais.filter((item) => item.ativo !== false).map((local) => (
              <option key={local.id} value={local.id}>{local.nome} · {local.andar}</option>
            ))}
          </SelectCampo>
          <SelectCampo id="rack-destino-horizontal" label="Rack de destino" value={form.rackDestinoId} onChange={(valor) => {
            alterar("rackDestinoId", valor);
            alterar("patchPanelId", "");
            alterar("portaPatchPanel", "");
          }}>
            <option value="">Selecione o rack</option>
            {racks.filter((item) => item.ativo !== false).map((rack) => (
              <option key={rack.id} value={rack.id}>{rack.nome} · {locais.find((local) => local.id === rack.localId)?.nome ?? "Local não atribuído"}</option>
            ))}
          </SelectCampo>
          <SelectCampo id="patch-panel-horizontal" label="Patch Panel" value={form.patchPanelId} onChange={(valor) => {
            alterar("patchPanelId", valor);
            alterar("portaPatchPanel", "");
          }}>
            <option value="">Selecione o Patch Panel</option>
            {patchPanelsDoRack.map((item) => <option key={item.id} value={item.id}>{item.nome} · {item.portasTotal} portas</option>)}
          </SelectCampo>
          <SelectCampo id="porta-patch-horizontal" label="Porta do Patch Panel" value={form.portaPatchPanel} onChange={(valor) => alterar("portaPatchPanel", valor)}>
            <option value="">Selecione uma porta</option>
            {Array.from({ length: patchPanels.find((item) => item.id === form.patchPanelId)?.portasTotal ?? 0 }, (_, index) => index + 1).map((porta) => (
              <option key={porta} value={porta}>Porta {porta}</option>
            ))}
          </SelectCampo>
          <SelectCampo id="ponto-horizontal" label="Ponto de Rede (opcional)" value={form.pontoRedeId} onChange={(valor) => alterar("pontoRedeId", valor)}>
            <option value="">Sem ponto associado</option>
            {pontos.filter((item) => item.ativo !== false && item.localId === form.localOrigemId).map((ponto) => (
              <option key={ponto.dbId ?? ponto.id} value={ponto.dbId ?? ""}>{ponto.id}</option>
            ))}
          </SelectCampo>
          <SelectCampo id="categoria-horizontal" label="Categoria do cabo" value={form.categoria} onChange={(valor) => alterar("categoria", valor)}>
            <option value="">Selecione</option>
            {CATEGORIAS.map((categoria) => <option key={categoria} value={categoria}>{categoria}</option>)}
          </SelectCampo>
          {rackHorizontal && (
            <p className="text-xs text-muted-foreground sm:col-span-2">
              Rack selecionado: {rackHorizontal.nome}. A relação com o ponto é opcional e não cria uma conexão automática.
            </p>
          )}
        </div>
      )}

      {form.tipo === "backbone" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectCampo id="rack-origem" label="Rack de origem" value={form.rackOrigemId} onChange={(valor) => alterar("rackOrigemId", valor)}>
            <option value="">Selecione o rack de origem</option>
            {racks.filter((item) => item.ativo !== false).map((rack) => <option key={rack.id} value={rack.id}>{rack.nome}</option>)}
          </SelectCampo>
          <SelectCampo id="rack-destino" label="Rack de destino" value={form.rackDestinoId} onChange={(valor) => alterar("rackDestinoId", valor)}>
            <option value="">Selecione o rack de destino</option>
            {racks.filter((item) => item.ativo !== false).map((rack) => <option key={rack.id} value={rack.id}>{rack.nome}</option>)}
          </SelectCampo>
          <SelectCampo id="meio-backbone" label="Meio de transmissão" value={form.meio} onChange={(valor) => {
            alterar("meio", valor as MeioCabo);
            alterar("categoria", valor === "cobre" ? "Cat6" : "");
            alterar("tipoFibra", "");
            alterar("quantidadeFibras", "");
          }}>
            <option value="cobre">Cobre</option>
            <option value="fibra_optica">Fibra óptica</option>
          </SelectCampo>
          {form.meio === "cobre" ? (
            <SelectCampo id="categoria-backbone" label="Categoria do cabo" value={form.categoria} onChange={(valor) => alterar("categoria", valor)}>
              <option value="">Selecione</option>
              {CATEGORIAS.map((categoria) => <option key={categoria} value={categoria}>{categoria}</option>)}
            </SelectCampo>
          ) : (
            <>
              <SelectCampo id="tipo-fibra-backbone" label="Tipo de fibra" value={form.tipoFibra} onChange={(valor) => alterar("tipoFibra", valor)}>
                <option value="">Selecione</option>
                {TIPOS_FIBRA.map((tipo) => <option key={tipo} value={tipo}>{tipo}</option>)}
              </SelectCampo>
              <label className="space-y-1.5 text-sm">
                <span>Quantidade de fibras</span>
                <Input type="number" min="1" step="1" value={form.quantidadeFibras} onChange={(event) => alterar("quantidadeFibras", event.target.value)} />
              </label>
            </>
          )}
          <label className="space-y-1.5 text-sm">
            <span>Terminação de origem</span>
            <Input maxLength={160} value={form.terminacaoOrigem} onChange={(event) => alterar("terminacaoOrigem", event.target.value)} placeholder="Ex.: DIO da sala técnica" />
          </label>
          <label className="space-y-1.5 text-sm">
            <span>Terminação de destino</span>
            <Input maxLength={160} value={form.terminacaoDestino} onChange={(event) => alterar("terminacaoDestino", event.target.value)} placeholder="Ex.: distribuidor do andar" />
          </label>
        </div>
      )}

      {form.tipo === "patch_cord" && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectCampo id="meio-patchcord" label="Tipo" value={form.meio} onChange={(valor) => {
              alterar("meio", valor as MeioCabo);
              alterar("categoria", valor === "cobre" ? "Cat6" : "");
              alterar("tipoFibra", "");
            }}>
              <option value="cobre">Cobre</option>
              <option value="fibra_optica">Fibra óptica</option>
            </SelectCampo>
            {form.meio === "cobre" ? (
              <SelectCampo id="categoria-patchcord" label="Categoria" value={form.categoria} onChange={(valor) => alterar("categoria", valor)}>
                <option value="">Selecione</option>
                {CATEGORIAS.map((categoria) => <option key={categoria} value={categoria}>{categoria}</option>)}
              </SelectCampo>
            ) : (
              <SelectCampo id="fibra-patchcord" label="Tipo de fibra" value={form.tipoFibra} onChange={(valor) => alterar("tipoFibra", valor)}>
                <option value="">Selecione</option>
                {TIPOS_FIBRA.map((tipo) => <option key={tipo} value={tipo}>{tipo}</option>)}
              </SelectCampo>
            )}
            <SelectCampo id="rack-patchcord" label="Rack relacionado (opcional)" value={form.rackId} onChange={(valor) => alterar("rackId", valor)}>
              <option value="">Sem rack associado</option>
              {racks.filter((item) => item.ativo !== false).map((rack) => <option key={rack.id} value={rack.id}>{rack.nome}</option>)}
            </SelectCampo>
          </div>
          {endpointFields("origem")}
          {endpointFields("destino")}
        </div>
      )}

      {erro && <p role="alert" className="rounded-md border border-red-800/50 bg-red-950/40 px-3 py-2 text-sm text-red-300">{erro}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={salvando}>{salvando ? "Salvando..." : inicial ? "Salvar alterações" : "Cadastrar cabeamento"}</Button>
        <Button type="button" variant="outline" onClick={aoCancelar} disabled={salvando}>Cancelar</Button>
      </div>
    </form>
  );
}
