import { useEffect, useState, type FormEvent } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BookmarkPlus, Pencil, Printer, Save, Trash2, X } from "lucide-react";
import { useAuth } from "./useauth";
import EtiquetaGrid from "./etiquetagrid";
import {
  criarModeloEtiqueta,
  editarModeloEtiqueta,
  excluirModeloEtiqueta,
  listarModelosEtiqueta,
  type EtiquetaModelo,
} from "./etiquetaservice";

function EtiquetaPainel() {
  const { usuario } = useAuth();
  const podeEditar = usuario?.cargo === "administrador" || usuario?.cargo === "gerente";
  const [menuImpressaoAberto, setMenuImpressaoAberto] = useState(false);
  const [modoSelecao, setModoSelecao] = useState<"unica" | "multiplas" | null>(null);
  const [etiquetasSelecionadas, setEtiquetasSelecionadas] = useState<Set<string>>(new Set());
  const [modelos, setModelos] = useState<EtiquetaModelo[]>([]);
  const [modeloSelecionadoId, setModeloSelecionadoId] = useState("");
  const [carregandoModelos, setCarregandoModelos] = useState(true);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [formAberto, setFormAberto] = useState(false);
  const [nomeModelo, setNomeModelo] = useState("");
  const [larguraModelo, setLarguraModelo] = useState("90");
  const [alturaModelo, setAlturaModelo] = useState("30");
  const [salvandoModelo, setSalvandoModelo] = useState(false);
  const [erroModelos, setErroModelos] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    listarModelosEtiqueta()
      .then((itens) => {
        if (!ativo) return;
        setModelos(itens);
        setModeloSelecionadoId(itens[0]?.id ?? "");
      })
      .catch((error: unknown) => {
        if (ativo) setErroModelos(error instanceof Error ? error.message : "Não foi possível carregar os modelos.");
      })
      .finally(() => {
        if (ativo) setCarregandoModelos(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const modeloSelecionado = modelos.find((modelo) => modelo.id === modeloSelecionadoId);
  const larguraMm = modeloSelecionado?.larguraMm ?? 90;
  const alturaMm = modeloSelecionado?.alturaMm ?? 30;

  function abrirNovoModelo() {
    setEditandoId(null);
    setNomeModelo("");
    setLarguraModelo(String(larguraMm));
    setAlturaModelo(String(alturaMm));
    setErroModelos(null);
    setFormAberto(true);
  }

  function abrirEdicaoModelo() {
    if (!modeloSelecionado) return;
    setEditandoId(modeloSelecionado.id);
    setNomeModelo(modeloSelecionado.nome);
    setLarguraModelo(String(modeloSelecionado.larguraMm));
    setAlturaModelo(String(modeloSelecionado.alturaMm));
    setErroModelos(null);
    setFormAberto(true);
  }

  async function salvarModelo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSalvandoModelo(true);
    setErroModelos(null);
    try {
      const dados = {
        nome: nomeModelo.trim(),
        larguraMm: Number(larguraModelo),
        alturaMm: Number(alturaModelo),
      };
      const salvo = editandoId
        ? await editarModeloEtiqueta(editandoId, dados)
        : await criarModeloEtiqueta(dados);
      setModelos((atuais) => {
        const semModeloAtual = atuais.filter((item) => item.id !== salvo.id);
        return [...semModeloAtual, salvo].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
      });
      setModeloSelecionadoId(salvo.id);
      setFormAberto(false);
    } catch (error) {
      setErroModelos(error instanceof Error ? error.message : "Não foi possível salvar o modelo.");
    } finally {
      setSalvandoModelo(false);
    }
  }

  async function removerModelo() {
    if (!modeloSelecionado || !window.confirm(`Excluir o modelo "${modeloSelecionado.nome}"?`)) return;
    setSalvandoModelo(true);
    setErroModelos(null);
    try {
      await excluirModeloEtiqueta(modeloSelecionado.id);
      const restantes = modelos.filter((item) => item.id !== modeloSelecionado.id);
      setModelos(restantes);
      setModeloSelecionadoId(restantes[0]?.id ?? "");
      setFormAberto(false);
    } catch (error) {
      setErroModelos(error instanceof Error ? error.message : "Não foi possível excluir o modelo.");
    } finally {
      setSalvandoModelo(false);
    }
  }

  function selecionarModo(modo: "unica" | "multiplas") {
    setModoSelecao(modo);
    setEtiquetasSelecionadas(new Set());
    setMenuImpressaoAberto(false);
  }

  function alternarSelecao(id: string) {
    setEtiquetasSelecionadas((atuais) => {
      if (modoSelecao === "unica") return new Set([id]);
      const novas = new Set(atuais);
      if (novas.has(id)) novas.delete(id);
      else novas.add(id);
      return novas;
    });
  }

  function imprimirSelecionadas() {
    if (etiquetasSelecionadas.size === 0) return;
    window.print();
  }

  function imprimirTodas() {
    setModoSelecao(null);
    setEtiquetasSelecionadas(new Set());
    setMenuImpressaoAberto(false);
    window.setTimeout(() => window.print(), 0);
  }

  return (
    <Card className="p-6 m-5">
      <CardHeader className="no-print p-0 mb-6 flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle>Pré-visualização de etiquetas</CardTitle>
          <CardDescription>Formato: PONTO / PATCH PANEL-PORTA / SWITCH-PORTA</CardDescription>
          {modoSelecao && (
            <CardDescription className="mt-2">
              {modoSelecao === "unica" ? "Selecione uma etiqueta." : "Selecione uma ou mais etiquetas."}
              {etiquetasSelecionadas.size > 0 && ` ${etiquetasSelecionadas.size} selecionada(s).`}
            </CardDescription>
          )}
        </div>

        <div className="relative flex flex-wrap items-center justify-end gap-2">
          {modoSelecao && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={imprimirSelecionadas}
                disabled={etiquetasSelecionadas.size === 0}
              >
                <Printer size={16} className="mr-2" />
                Imprimir seleção
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setModoSelecao(null);
                  setEtiquetasSelecionadas(new Set());
                }}
              >
                Cancelar
              </Button>
            </>
          )}
          <Button type="button" onClick={() => setMenuImpressaoAberto((aberto) => !aberto)} aria-expanded={menuImpressaoAberto}>
            <Printer size={16} className="mr-2" />
            Imprimir
          </Button>
          {menuImpressaoAberto && (
            <div className="absolute right-0 top-full z-30 mt-2 w-72 rounded-lg border bg-popover p-2 text-popover-foreground shadow-lg">
              <button
                type="button"
                className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-accent"
                onClick={() => selecionarModo("unica")}
              >
                <span className="block font-medium">Imprimir só uma</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">Escolha uma etiqueta antes de imprimir.</span>
              </button>
              <button
                type="button"
                className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-accent"
                onClick={() => selecionarModo("multiplas")}
              >
                <span className="block font-medium">Selecionar mais de uma</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">Escolha várias etiquetas ou selecione todas.</span>
              </button>
              <button
                type="button"
                className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-accent"
                onClick={() => {
                  imprimirTodas();
                }}
              >
                <span className="block font-medium">Imprimir todos</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">Imprime todas as etiquetas cadastradas.</span>
              </button>
            </div>
          )}
        </div>
      </CardHeader>

      <section className="no-print mb-6 rounded-xl border bg-muted/10 p-4" aria-labelledby="modelos-etiqueta-titulo">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 id="modelos-etiqueta-titulo" className="font-semibold">Modelos de etiquetas salvos</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Selecione o tamanho para impressão. Os modelos ficam disponíveis para todos os usuários.
            </p>
          </div>
          {podeEditar && (
            <Button type="button" variant="outline" size="sm" onClick={abrirNovoModelo}>
              <BookmarkPlus size={16} className="mr-2" />
              Novo modelo
            </Button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[14rem] flex-1 space-y-1.5">
            <Label htmlFor="modelo-etiqueta">Modelo selecionado</Label>
            <select
              id="modelo-etiqueta"
              value={modeloSelecionadoId}
              onChange={(event) => setModeloSelecionadoId(event.target.value)}
              disabled={carregandoModelos || modelos.length === 0}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              {modelos.length === 0
                ? <option value="">{carregandoModelos ? "Carregando modelos..." : "Padrão — 90 × 30 mm"}</option>
                : modelos.map((modelo) => (
                  <option key={modelo.id} value={modelo.id}>
                    {modelo.nome} — {modelo.larguraMm} × {modelo.alturaMm} mm
                  </option>
                ))}
            </select>
          </div>
          <p className="pb-2 text-sm text-muted-foreground">
            Tamanho: {larguraMm} × {alturaMm} mm
          </p>
          {podeEditar && modeloSelecionado && (
            <>
              <Button type="button" variant="outline" size="sm" onClick={abrirEdicaoModelo}>
                <Pencil size={15} className="mr-2" /> Editar tamanho
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => void removerModelo()} disabled={salvandoModelo}>
                <Trash2 size={15} className="mr-2" /> Excluir modelo
              </Button>
            </>
          )}
        </div>

        {formAberto && podeEditar && (
          <form onSubmit={(event) => void salvarModelo(event)} className="mt-4 grid gap-3 rounded-lg border bg-card p-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="nome-modelo-etiqueta">Nome do modelo</Label>
              <Input
                id="nome-modelo-etiqueta"
                value={nomeModelo}
                onChange={(event) => setNomeModelo(event.target.value)}
                maxLength={80}
                minLength={2}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="largura-modelo-etiqueta">Largura (mm)</Label>
              <Input
                id="largura-modelo-etiqueta"
                type="number"
                min={75}
                max={194}
                step={1}
                value={larguraModelo}
                onChange={(event) => setLarguraModelo(event.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="altura-modelo-etiqueta">Altura (mm)</Label>
              <Input
                id="altura-modelo-etiqueta"
                type="number"
                min={30}
                max={281}
                step={1}
                value={alturaModelo}
                onChange={(event) => setAlturaModelo(event.target.value)}
                required
              />
            </div>
            <p className="text-xs text-muted-foreground sm:col-span-2">
              Dimensões inteiras em milímetros, limitadas à área imprimível da folha A4.
            </p>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <Button type="submit" disabled={salvandoModelo}>
                <Save size={15} className="mr-2" /> {salvandoModelo ? "Salvando..." : "Salvar modelo"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setFormAberto(false)} disabled={salvandoModelo}>
                <X size={15} className="mr-2" /> Cancelar
              </Button>
            </div>
          </form>
        )}
        {erroModelos && <p role="alert" className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">{erroModelos}</p>}
      </section>

      <EtiquetaGrid
        modoSelecao={modoSelecao}
        selecionadas={etiquetasSelecionadas}
        larguraMm={larguraMm}
        alturaMm={alturaMm}
        aoAlternarSelecao={alternarSelecao}
        aoSelecionarTodas={(ids) => setEtiquetasSelecionadas(new Set(ids))}
      />
    </Card>
  );
}

export default EtiquetaPainel;