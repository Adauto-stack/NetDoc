import { useCallback, useEffect, useState } from "react";
import { History, RotateCcw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Layout from "../components/layout";
import { desfazerAcaoHistorico, listarHistorico, type AcaoHistorico } from "../components/historicoservice";
import { ROTULOS_CARGO } from "../components/authcontext";
import { useEquipamentos } from "../components/equipamentoscontexto";

const DATA_BRASILIA = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  dateStyle: "short",
  timeStyle: "medium",
});

const ROTULOS_ACAO: Record<AcaoHistorico["acao"], string> = {
  criar: "Criou",
  editar: "Editou",
  excluir: "Excluiu",
  desativar: "Desativou",
  layout: "Editou topologia",
};

function Historico() {
  const { recarregar } = useEquipamentos();
  const [acoes, setAcoes] = useState<AcaoHistorico[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [emDesfazer, setEmDesfazer] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      setAcoes(await listarHistorico());
      setErro(null);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar o histórico.");
    } finally {
      setCarregando(false);
    }
  }, []);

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
    <div className="w-full space-y-4 p-2 sm:p-4">
      <Layout Titulo="Histórico" descricao="Ações administrativas e restauração de alterações recentes" />

      <Card className="mx-3 sm:mx-4">
        <CardHeader>
          <div className="flex items-start gap-3">
            <span className="rounded-xl bg-primary/10 p-2 text-primary"><History size={20} /></span>
            <div>
              <CardTitle>Ações recentes</CardTitle>
              <CardDescription>Horários apresentados no fuso de Brasília (UTC−3).</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {erro && (
            <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
              <span>{erro}</span>
              <Button type="button" size="sm" variant="outline" onClick={() => void carregar()}>
                Tentar novamente
              </Button>
            </div>
          )}
          {carregando ? (
            <p role="status" className="py-8 text-center text-sm text-muted-foreground">Carregando histórico...</p>
          ) : erro && acoes.length === 0 ? (
            <p role="status" className="py-8 text-center text-sm text-muted-foreground">O histórico não pôde ser carregado.</p>
          ) : acoes.length === 0 ? (
            <div className="py-10 text-center">
              <History className="mx-auto mb-3 text-muted-foreground" size={28} />
              <p className="font-medium">Ainda não há ações registradas.</p>
              <p className="mt-1 text-sm text-muted-foreground">Novas alterações administrativas aparecerão aqui.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[42rem] text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                    <th className="py-3 pr-4 font-medium">Ação</th>
                    <th className="py-3 pr-4 font-medium">Responsável</th>
                    <th className="py-3 pr-4 font-medium">Cargo</th>
                    <th className="py-3 pr-4 font-medium">Data e horário</th>
                    <th className="py-3 text-right font-medium">Opções</th>
                  </tr>
                </thead>
                <tbody>
                  {acoes.map((acao) => (
                    <tr key={acao.id} className="border-b last:border-0">
                      <td className="py-3 pr-4">
                        <p className="font-medium">{ROTULOS_ACAO[acao.acao]}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{acao.descricao}</p>
                      </td>
                      <td className="py-3 pr-4">{acao.usuarioNome}</td>
                      <td className="py-3 pr-4 text-muted-foreground">{ROTULOS_CARGO[acao.usuarioCargo]}</td>
                      <td className="py-3 pr-4 whitespace-nowrap text-muted-foreground">
                        {DATA_BRASILIA.format(new Date(acao.criadoEm))}
                      </td>
                      <td className="py-3 text-right">
                        {acao.desfeitoEm ? (
                          <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">Desfeito</span>
                        ) : acao.podeDesfazer ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={emDesfazer !== null}
                            onClick={() => void desfazer(acao)}
                          >
                            <RotateCcw size={14} /> {emDesfazer === acao.id ? "Desfazendo..." : "Desfazer"}
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">Indisponível</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default Historico;
