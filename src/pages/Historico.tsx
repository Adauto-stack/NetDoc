import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  CalendarClock,
  CheckCircle2,
  Clock3,
  FilePlus2,
  History,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  Workflow,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Layout from "../components/layout";
import { desfazerAcaoHistorico, listarHistorico, type AcaoHistorico } from "../components/historicoservice";
import { ROTULOS_CARGO } from "../components/authcontext";
import { useEquipamentos } from "../components/equipamentoscontexto";

type FiltroAcao = "todas" | AcaoHistorico["acao"];

const DATA_BRASILIA = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  dateStyle: "short",
  timeStyle: "medium",
});

const ROTULOS_ACAO: Record<AcaoHistorico["acao"], string> = {
  criar: "Criação",
  editar: "Edição",
  excluir: "Exclusão",
  desativar: "Desativação",
  layout: "Layout da topologia",
};

function IconeAcao({ acao }: { acao: AcaoHistorico["acao"] }) {
  const classes = "h-4 w-4";
  if (acao === "criar") return <FilePlus2 className={classes} />;
  if (acao === "editar") return <Pencil className={classes} />;
  if (acao === "excluir") return <Trash2 className={classes} />;
  if (acao === "desativar") return <Archive className={classes} />;
  return <Workflow className={classes} />;
}

function contarDiasRestantes(expiraEm: string) {
  return Math.max(0, Math.ceil((new Date(expiraEm).getTime() - Date.now()) / 86_400_000));
}

function Historico() {
  const { recarregar } = useEquipamentos();
  const [acoes, setAcoes] = useState<AcaoHistorico[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [emDesfazer, setEmDesfazer] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [filtroAcao, setFiltroAcao] = useState<FiltroAcao>("todas");
  const [busca, setBusca] = useState("");

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      setAcoes(await listarHistorico());
      setErro(null);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar o histórico.");
    } finally {
      setCarregando(false);
    }
  }, []);

  const filtradas = acoes.filter((acao) => {
    if (filtroAcao !== "todas" && acao.acao !== filtroAcao) return false;
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    if (!termo) return true;
    return `${acao.descricao} ${acao.usuarioNome} ${ROTULOS_ACAO[acao.acao]}`
      .toLocaleLowerCase("pt-BR")
      .includes(termo);
  });
  const criadas = acoes.filter((acao) => acao.acao === "criar").length;
  const editadas = acoes.filter((acao) => acao.acao === "editar").length;
  const excluidas = acoes.filter((acao) => acao.acao === "excluir").length;

  useEffect(() => {
    let active = true;
    listarHistorico()
      .then((items) => {
        if (active) {
          setAcoes(items);
          setErro(null);
        }
      })
      .catch((error: unknown) => {
        if (active) setErro(error instanceof Error ? error.message : "Não foi possível carregar o histórico.");
      })
      .finally(() => {
        if (active) setCarregando(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function desfazer(acao: AcaoHistorico) {
    if (!window.confirm(`Desfazer: ${acao.descricao}`)) return;
    setEmDesfazer(acao.id);
    setErro(null);
    try {
      await desfazerAcaoHistorico(acao.id);
      await carregar();
      try {
        await recarregar();
      } catch (error) {
        const detalhe = error instanceof Error ? ` ${error.message}` : "";
        setErro(`A ação foi desfeita, mas os dados do inventário não puderam ser atualizados.${detalhe}`);
      }
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível desfazer esta ação.");
    } finally {
      setEmDesfazer(null);
    }
  }

  return (
    <div className="w-full space-y-5 px-3 py-4 sm:px-5">
      <Layout Titulo="Histórico" descricao="Acompanhe e restaure ações recentes da equipe" />

      <section className="relative mx-1 overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/10 via-card to-card p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
              <History size={23} />
            </span>
            <div>
              <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Registro de atividades</h2>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                Ações da equipe, com possibilidade de desfazer alterações recentes.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-2 text-xs font-medium text-muted-foreground">
            <CalendarClock size={15} className="text-primary" />
            Retenção de 14 dias · Horário de Brasília
          </span>
        </div>
      </section>

      <div className="grid gap-3 px-1 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { rotulo: "Ações disponíveis", valor: acoes.length, detalhe: "Últimos 14 dias", icone: <History size={17} />, cor: "text-primary bg-primary/10" },
          { rotulo: "Criações", valor: criadas, detalhe: "Novos registros", icone: <FilePlus2 size={17} />, cor: "text-emerald-600 bg-emerald-500/10" },
          { rotulo: "Edições", valor: editadas, detalhe: "Registros atualizados", icone: <Pencil size={17} />, cor: "text-amber-600 bg-amber-500/10" },
          { rotulo: "Exclusões", valor: excluidas, detalhe: "Itens removidos", icone: <Trash2 size={17} />, cor: "text-red-600 bg-red-500/10" },
        ].map((item) => (
          <Card key={item.rotulo} className="border-border/70 bg-card/80">
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{item.rotulo}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">{item.valor}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.detalhe}</p>
              </div>
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.cor}`}>{item.icone}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mx-1 overflow-hidden border-border/70">
        <CardContent className="p-0">
          <div className="border-b bg-muted/20 p-4 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h3 className="font-semibold tracking-tight">Atividade recente</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {filtradas.length} de {acoes.length} ações · Cada registro expira após 14 dias.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void carregar()}
                disabled={carregando}
              >
                <RefreshCw size={15} className={`mr-2 ${carregando ? "animate-spin" : ""}`} />
                Atualizar
              </Button>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_15rem]">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={busca}
                  onChange={(event) => setBusca(event.target.value)}
                  placeholder="Buscar por ação ou responsável..."
                  aria-label="Buscar no histórico"
                  className="pl-9"
                />
              </div>
              <div className="relative">
                <SlidersHorizontal size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <select
                  value={filtroAcao}
                  onChange={(event) => setFiltroAcao(event.target.value as FiltroAcao)}
                  aria-label="Filtrar por tipo de ação"
                  className="h-10 w-full appearance-none rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <option value="todas">Todas as ações</option>
                  <option value="criar">Criadas</option>
                  <option value="editar">Editadas</option>
                  <option value="excluir">Excluídas</option>
                  <option value="desativar">Desativadas</option>
                  <option value="layout">Layouts alterados</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-3 p-4 sm:p-5">
            {erro && (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
                <span>{erro}</span>
                <Button type="button" size="sm" variant="outline" onClick={() => void carregar()}>
                  Tentar novamente
                </Button>
              </div>
            )}
            {carregando ? (
              <p role="status" className="py-10 text-center text-sm text-muted-foreground">Carregando atividades...</p>
            ) : erro && acoes.length === 0 ? (
              <p role="status" className="py-10 text-center text-sm text-muted-foreground">O histórico não pôde ser carregado.</p>
            ) : filtradas.length === 0 ? (
              <div className="rounded-xl border border-dashed py-12 text-center">
                <Search className="mx-auto mb-3 text-muted-foreground" size={25} />
                <p className="font-medium">{acoes.length ? "Nenhuma ação corresponde ao filtro." : "Ainda não há ações registradas."}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {acoes.length ? "Tente outro termo ou tipo de ação." : "Novas ações aparecerão aqui."}
                </p>
              </div>
            ) : (
              filtradas.map((acao) => {
                const diasRestantes = contarDiasRestantes(acao.expiraEm);
                return (
                  <article
                    key={acao.id}
                    className="group rounded-xl border bg-card p-4 transition-all hover:border-primary/30 hover:shadow-sm sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          acao.acao === "criar" ? "bg-emerald-500/10 text-emerald-600"
                            : acao.acao === "editar" ? "bg-amber-500/10 text-amber-600"
                              : acao.acao === "excluir" ? "bg-red-500/10 text-red-600"
                                : "bg-primary/10 text-primary"
                        }`}>
                          <IconeAcao acao={acao.acao} />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold">{ROTULOS_ACAO[acao.acao]}</span>
                            <span className="rounded-full border bg-muted/50 px-2 py-0.5 text-[11px] text-muted-foreground">
                              {acao.entidade.replaceAll("_", " ")}
                            </span>
                          </div>
                          <p className="mt-1.5 break-words text-sm text-foreground/90">{acao.descricao}</p>
                          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                            <span className="font-medium text-foreground/80">{acao.usuarioNome}</span>
                            <span>{ROTULOS_CARGO[acao.usuarioCargo]}</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock3 size={13} /> {DATA_BRASILIA.format(new Date(acao.criadoEm))}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="ml-12 flex shrink-0 flex-wrap items-center gap-2 sm:ml-0">
                        {acao.desfeitoEm ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                            <CheckCircle2 size={13} /> Desfeito
                          </span>
                        ) : acao.podeDesfazer ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={emDesfazer !== null}
                            onClick={() => void desfazer(acao)}
                          >
                            <RotateCcw size={14} className="mr-1.5" />
                            {emDesfazer === acao.id ? "Desfazendo..." : "Desfazer"}
                          </Button>
                        ) : (
                          <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">Indisponível</span>
                        )}
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs ${
                          diasRestantes <= 2 ? "border-amber-500/30 bg-amber-500/10 text-amber-700"
                            : "border-border bg-muted/30 text-muted-foreground"
                        }`}>
                          <Clock3 size={12} />
                          {diasRestantes === 0 ? "Expira hoje" : `${diasRestantes} ${diasRestantes === 1 ? "dia" : "dias"}`}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default Historico;
