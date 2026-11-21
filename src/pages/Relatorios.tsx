import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  Download,
  FileSpreadsheet,
  FileText,
  LoaderCircle,
  Pencil,
  Plus,
  Save,
  Star,
  Trash2,
  X,
} from "lucide-react";
import Layout from "../components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "../components/useauth";
import type { Documento, ResumoRelatorios, TipoRelatorio, VersaoDocumento } from "../components/relatoriosdata";

interface RespostaInicial {
  resumo: ResumoRelatorios;
  documentos: Documento[];
}

async function jsonApi<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  let body: { data?: T; mensagem?: string } = {};
  if (text) {
    try {
      body = JSON.parse(text) as { data?: T; mensagem?: string };
    } catch {
      throw new Error(`O servidor de relatórios respondeu em formato inválido (HTTP ${response.status}).`);
    }
  }
  if (!response.ok) throw new Error(body.mensagem ?? `Falha ao consultar relatórios (${response.status}).`);
  if (body.data === undefined) throw new Error("A resposta do servidor não contém os dados esperados.");
  return body.data;
}

function dataHora(value: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

function nomeBaixado(response: Response, fallback: string) {
  const disposition = response.headers.get("content-disposition");
  const encodedName = disposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  if (!encodedName) return fallback;
  try {
    return decodeURIComponent(encodedName);
  } catch {
    return fallback;
  }
}

export default function Relatorios() {
  const { usuario } = useAuth();
  const podeGerenciar = usuario?.cargo === "administrador" || usuario?.cargo === "gerente";
  const [resposta, setResposta] = useState<RespostaInicial | null>(null);
  const [versoes, setVersoes] = useState<VersaoDocumento[]>([]);
  const [salvos, setSalvos] = useState<VersaoDocumento[]>([]);
  const [selecionado, setSelecionado] = useState<TipoRelatorio | null>(null);
  const [aba, setAba] = useState<"documentos" | "salvos">("documentos");
  const [carregando, setCarregando] = useState(true);
  const [carregandoVersoes, setCarregandoVersoes] = useState(false);
  const [processando, setProcessando] = useState<string | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [tituloEditado, setTituloEditado] = useState("");
  const [observacaoEditada, setObservacaoEditada] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const carregarResumo = useCallback(async () => {
    try {
      setResposta(await jsonApi<RespostaInicial>("/api/relatorios"));
      setErro(null);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar os relatórios.");
    } finally {
      setCarregando(false);
    }
  }, []);

  const carregarSalvos = useCallback(async () => {
    setSalvos(await jsonApi<VersaoDocumento[]>("/api/relatorios/salvos"));
  }, []);

  useEffect(() => {
    let ativo = true;
    void jsonApi<RespostaInicial>("/api/relatorios")
      .then((dados) => {
        if (!ativo) return;
        setResposta(dados);
        setErro(null);
      })
      .catch((error: unknown) => {
        if (ativo) setErro(error instanceof Error ? error.message : "Não foi possível carregar os relatórios.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    void jsonApi<VersaoDocumento[]>("/api/relatorios/salvos")
      .then((dados) => {
        if (ativo) setSalvos(dados);
      })
      .catch((error: unknown) => {
        if (ativo) setErro(error instanceof Error ? error.message : "Não foi possível carregar os documentos salvos.");
      });
    return () => {
      ativo = false;
    };
  }, []);

  async function acessar(tipo: TipoRelatorio) {
    setSelecionado(tipo);
    setCarregandoVersoes(true);
    setErro(null);
    try {
      setVersoes(await jsonApi<VersaoDocumento[]>(`/api/relatorios/${tipo}/versoes`));
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar as versões.");
    } finally {
      setCarregandoVersoes(false);
    }
  }

  async function baixar(versao: VersaoDocumento) {
    const key = `download-${versao.id}`;
    setProcessando(key);
    setErro(null);
    try {
      const response = await fetch(`/api/relatorios/${versao.tipo}/versoes/${versao.id}/arquivo`, {
        credentials: "same-origin",
      });
      if (!response.ok) {
        const text = await response.text();
        let mensagemErro = `Falha ao baixar o documento (${response.status}).`;
        try {
          mensagemErro = (JSON.parse(text) as { mensagem?: string }).mensagem ?? mensagemErro;
        } catch {
          // Mantém a mensagem HTTP quando o proxy não retornou JSON.
        }
        throw new Error(mensagemErro);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = nomeBaixado(response, versao.nomeArquivo);
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível baixar o documento.");
    } finally {
      setProcessando(null);
    }
  }

  async function gerar(tipo: TipoRelatorio) {
    const key = `generate-${tipo}`;
    setProcessando(key);
    setMensagem(null);
    setErro(null);
    try {
      await jsonApi<VersaoDocumento>(`/api/relatorios/${tipo}/versoes`, { method: "POST" });
      setMensagem("Nova versão gerada a partir dos dados atuais do banco.");
      await carregarResumo();
      if (selecionado === tipo) await acessar(tipo);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível gerar o relatório.");
    } finally {
      setProcessando(null);
    }
  }

  async function alternarSalvo(versao: VersaoDocumento) {
    const key = `save-${versao.id}`;
    setProcessando(key);
    setErro(null);
    try {
      await jsonApi<void>(
        `/api/relatorios/${versao.tipo}/versoes/${versao.id}/salvar`,
        versao.salvo ? { method: "DELETE" } : { method: "POST" },
      );
      await Promise.all([carregarSalvos(), selecionado ? acessar(selecionado) : Promise.resolve()]);
      setMensagem(versao.salvo
        ? "Documento removido dos salvos; o prazo de expiração reiniciou caso já tenha uma versão mais recente."
        : "Documento salvo na sua aba pessoal; a versão não expirará enquanto estiver salva por alguém.");
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível atualizar os salvos.");
    } finally {
      setProcessando(null);
    }
  }

  function iniciarEdicao(versao: VersaoDocumento) {
    setEditando(versao.id);
    setTituloEditado(versao.titulo);
    setObservacaoEditada(versao.observacao ?? "");
  }

  async function salvarMetadados(versao: VersaoDocumento) {
    setProcessando(`edit-${versao.id}`);
    setErro(null);
    try {
      await jsonApi<VersaoDocumento>(`/api/relatorios/${versao.tipo}/versoes/${versao.id}`, {
        method: "PATCH",
        body: JSON.stringify({ titulo: tituloEditado, observacao: observacaoEditada }),
      });
      setEditando(null);
      await Promise.all([
        selecionado ? acessar(selecionado) : Promise.resolve(),
        carregarSalvos(),
      ]);
      setMensagem("Título e observação atualizados. O conteúdo original da versão permaneceu inalterado.");
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível editar os metadados.");
    } finally {
      setProcessando(null);
    }
  }

  async function excluir(versao: VersaoDocumento) {
    if (!window.confirm(`Excluir permanentemente a versão "${versao.titulo}"?`)) return;
    setProcessando(`delete-${versao.id}`);
    setErro(null);
    try {
      await jsonApi<void>(`/api/relatorios/${versao.tipo}/versoes/${versao.id}`, { method: "DELETE" });
      await Promise.all([
        carregarResumo(),
        carregarSalvos(),
        selecionado ? acessar(selecionado) : Promise.resolve(),
      ]);
      setMensagem("Versão excluída.");
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível excluir a versão.");
    } finally {
      setProcessando(null);
    }
  }

  function versaoCard(versao: VersaoDocumento, mostrarTipo = false) {
    const Icone = versao.nomeArquivo.toLowerCase().endsWith(".xlsx") ? FileSpreadsheet : FileText;
    return (
      <article key={versao.id} className="space-y-3 rounded-xl border bg-card p-4">
        {editando === versao.id ? (
          <div className="space-y-3">
            <label className="block space-y-1 text-sm font-medium">
              Título da versão
              <input value={tituloEditado} onChange={(event) => setTituloEditado(event.target.value)} maxLength={160} className="h-10 w-full rounded-lg border border-input bg-background px-3" />
            </label>
            <label className="block space-y-1 text-sm font-medium">
              Observação
              <textarea value={observacaoEditada} onChange={(event) => setObservacaoEditada(event.target.value)} maxLength={2000} rows={3} className="w-full rounded-lg border border-input bg-background p-3" />
            </label>
            <div className="flex gap-2">
              <Button size="sm" disabled={processando === `edit-${versao.id}`} onClick={() => void salvarMetadados(versao)}>
                <Save size={15} /> Salvar metadados
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEditando(null)}><X size={15} /> Cancelar</Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="rounded-lg bg-primary/10 p-2 text-primary"><Icone size={18} /></span>
                <div className="min-w-0">
                  <p className="font-medium">{versao.titulo}</p>
                  <p className="break-all text-xs text-muted-foreground">{versao.nomeArquivo}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {mostrarTipo && `${versao.tipo} · `}{dataHora(versao.criadoEm)}
                    {versao.geradoPor && ` · ${versao.geradoPor}`}
                    {versao.atual && " · atual"}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={processando === `download-${versao.id}`} onClick={() => void baixar(versao)}>
                  {processando === `download-${versao.id}` ? <LoaderCircle className="animate-spin" size={15} /> : <Download size={15} />}
                  Baixar
                </Button>
                <Button size="sm" variant={versao.salvo ? "default" : "outline"} disabled={processando === `save-${versao.id}`} onClick={() => void alternarSalvo(versao)}>
                  <Star size={15} /> {versao.salvo ? "Salvo" : "Salvar"}
                </Button>
                {podeGerenciar && (
                  <>
                    <Button size="icon" variant="ghost" aria-label="Editar título e observação" onClick={() => iniciarEdicao(versao)}><Pencil size={15} /></Button>
                    <Button size="icon" variant="ghost" aria-label="Excluir versão" disabled={processando === `delete-${versao.id}`} onClick={() => void excluir(versao)}><Trash2 size={15} /></Button>
                  </>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>
                {versao.salvo
                  ? "Salvo na sua biblioteca; sem expiração."
                  : versao.atual
                    ? "Versão atual; sem expiração."
                    : versao.salvoPorAlguem
                      ? "Sem expiração enquanto permanecer salva por um usuário."
                      : `Expira em ${versao.expiraEm ? dataHora(versao.expiraEm) : "30 dias após ser substituída"}.`}
              </span>
              {versao.observacao && <span className="basis-full">{versao.observacao}</span>}
            </div>
          </>
        )}
      </article>
    );
  }

  const tituloSelecionado = resposta?.documentos.find((documento) => documento.tipo === selecionado)?.titulo;

  return (
    <div className="space-y-5">
      <div className="p-2 sm:p-4"><Layout Titulo="Relatórios" descricao="Documentação gerada a partir dos cadastros reais" /></div>

      {erro && <p role="alert" className="mx-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">{erro}</p>}
      {mensagem && <p role="status" className="mx-4 rounded-lg border border-blue-500/30 bg-blue-500/10 p-3 text-sm text-blue-700 dark:text-blue-300">{mensagem}</p>}

      <section className="grid gap-3 px-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Pontos de rede", resposta?.resumo.pontos],
          ["Racks", resposta?.resumo.racks],
          ["Switches", resposta?.resumo.switches],
          ["Testes de certificação", resposta?.resumo.testes],
        ].map(([label, total]) => (
          <Card key={String(label)}>
            <CardHeader className="pb-2"><CardDescription>{label}</CardDescription><CardTitle>{carregando ? "…" : total ?? "—"}</CardTitle></CardHeader>
          </Card>
        ))}
      </section>

      <section className="space-y-4 px-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Documentos técnicos</h2>
            <p className="text-sm text-muted-foreground">Gere snapshots com os dados do banco e consulte suas versões.</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant={aba === "documentos" ? "default" : "outline"} onClick={() => { setAba("documentos"); setSelecionado(null); }}>Documentos</Button>
            <Button size="sm" variant={aba === "salvos" ? "default" : "outline"} onClick={() => { setAba("salvos"); setSelecionado(null); }}><Archive size={15} /> Salvos ({salvos.length})</Button>
          </div>
        </div>

        {aba === "documentos" ? (
          <div className="space-y-3">
            {carregando ? <p className="py-8 text-center text-sm text-muted-foreground">Carregando relatórios...</p> : (resposta?.documentos ?? []).map((documento) => {
              const Icone = documento.formato === "XLSX" ? FileSpreadsheet : FileText;
              return (
                <Card key={documento.tipo}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3">
                      <span className="rounded-lg bg-primary/10 p-2 text-primary"><Icone size={20} /></span>
                      <div>
                        <p className="font-medium">{documento.titulo}</p>
                        <p className="text-xs text-muted-foreground">
                          {documento.formato} · {documento.versoes} versão(ões)
                          {documento.ultimaVersao ? ` · atualizada ${dataHora(documento.ultimaVersao)}` : " · ainda não gerado"}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => void acessar(documento.tipo)}>Acessar</Button>
                      {podeGerenciar && (
                        <Button size="sm" disabled={processando === `generate-${documento.tipo}`} onClick={() => void gerar(documento.tipo)}>
                          {processando === `generate-${documento.tipo}` ? <LoaderCircle size={15} className="animate-spin" /> : <Plus size={15} />}
                          Gerar versão
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardHeader><CardTitle>Documentos salvos</CardTitle><CardDescription>Esta lista é individual e não expira enquanto a versão estiver salva por algum usuário.</CardDescription></CardHeader>
            <CardContent className="space-y-3">
              {!salvos.length ? <p className="py-5 text-center text-sm text-muted-foreground">Você ainda não salvou versões.</p> : salvos.map((versao) => versaoCard(versao, true))}
            </CardContent>
          </Card>
        )}

        {aba === "documentos" && selecionado && (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><CardTitle>{tituloSelecionado}</CardTitle><CardDescription>Versões disponíveis; salvar uma versão a mantém fora da expiração automática.</CardDescription></div>
                <Button size="sm" variant="ghost" onClick={() => setSelecionado(null)} aria-label="Fechar versões"><X size={16} /></Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {carregandoVersoes ? <p className="flex justify-center py-5"><LoaderCircle className="animate-spin" size={18} /></p> : !versoes.length ? (
                <p className="py-5 text-center text-sm text-muted-foreground">Nenhuma versão foi gerada ainda.</p>
              ) : versoes.map((versao) => versaoCard(versao))}
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
