import { useCallback, useEffect, useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import BotaoAdicionar from "../components/botaoadicionar";
import AcoesDaLinha from "../components/acoesdalinha";
import {
  excluirLocal,
  excluirRack,
  listarLocais,
  listarRacks,
  type LocalRegistro,
  type RackRegistro,
} from "../components/infraestruturaservice";
import { useEquipamentos } from "../components/equipamentoscontexto";
import { useAuth } from "../components/useauth";

function Infraestrutura() {
  const { usuario } = useAuth();
  const podeEditar = usuario?.cargo === "administrador" || usuario?.cargo === "gerente";
  const { recarregar: recarregarInventario } = useEquipamentos();
  const [locais, setLocais] = useState<LocalRegistro[]>([]);
  const [racks, setRacks] = useState<RackRegistro[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      const [locaisAtuais, racksAtuais] = await Promise.all([listarLocais(), listarRacks()]);
      setLocais(locaisAtuais);
      setRacks(racksAtuais);
      setErro(null);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar a infraestrutura.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    let ativo = true;
    Promise.all([listarLocais(), listarRacks()])
      .then(([locaisAtuais, racksAtuais]) => {
        if (!ativo) return;
        setLocais(locaisAtuais);
        setRacks(racksAtuais);
        setErro(null);
      })
      .catch((error: unknown) => {
        if (ativo) setErro(error instanceof Error ? error.message : "Não foi possível carregar a infraestrutura.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  async function removerLocal(local: LocalRegistro) {
    if (!window.confirm(`Desativar o local ${local.nome} e os registros associados? Você poderá desfazer essa ação pelo Histórico.`)) return;
    try {
      await excluirLocal(local.id);
      await carregar();
      await recarregarInventario();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível excluir o local.");
    }
  }

  async function removerRack(rack: RackRegistro) {
    if (!window.confirm(`Excluir o rack ${rack.nome}? Essa ação ficará registrada e poderá ser desfeita no Histórico.`)) return;
    try {
      await excluirRack(rack.id);
      await carregar();
      await recarregarInventario();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível excluir o rack.");
    }
  }

  return (
    <div className="space-y-6">
      {erro && (
        <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {erro}
        </div>
      )}
      {carregando && <p role="status" className="text-sm text-muted-foreground">Carregando infraestrutura...</p>}

      <Card className="p-6">
        <CardHeader className="mb-4 flex flex-row items-center justify-between space-y-0 p-0">
          <div>
            <CardTitle>Locais</CardTitle>
            <CardDescription>Ambientes da escola por onde a rede passa</CardDescription>
          </div>
          {podeEditar && <BotaoAdicionar to="/configuracoes/adicionar-local" label="Adicionar local" />}
        </CardHeader>

        <CardContent className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                <th className="py-3 pr-4 font-medium">Nome</th>
                <th className="py-3 pr-4 font-medium">Bloco</th>
                <th className="py-3 pr-4 font-medium">Descrição</th>
                {podeEditar && <th className="py-3 font-medium" aria-label="Ações" />}
              </tr>
            </thead>
            <tbody>
              {locais.map((local) => (
                <tr key={local.id} className={`border-b last:border-0 hover:bg-muted/40 ${local.ativo === false ? "bg-muted/40 text-muted-foreground" : ""}`}>
                  <td className="py-3 pr-4 font-medium">
                    {local.nome}
                    {local.ativo === false && <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">Inativo</span>}
                  </td>
                  <td className="py-3 pr-4">{local.bloco}</td>
                  <td className="py-3 pr-4 text-muted-foreground">{local.descricao || "—"}</td>
                  {podeEditar && <td className="py-3">
                    <AcoesDaLinha
                      nome={local.nome}
                      editarPara={`/configuracoes/editar-local/${local.id}`}
                      aoExcluir={() => void removerLocal(local)}
                      excluirDesabilitado={local.ativo === false}
                    />
                  </td>}
                </tr>
              ))}
              {!carregando && locais.length === 0 && (
                <tr><td colSpan={4} className="py-6 text-center text-muted-foreground">Nenhum local cadastrado.</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card className="p-6">
        <CardHeader className="mb-4 flex flex-row items-center justify-between space-y-0 p-0">
          <div>
            <CardTitle>Racks</CardTitle>
            <CardDescription>Racks físicos instalados na escola</CardDescription>
          </div>
          {podeEditar && <BotaoAdicionar to="/configuracoes/adicionar-rack" label="Adicionar rack" />}
        </CardHeader>

        <CardContent className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                <th className="py-3 pr-4 font-medium">Nome</th>
                <th className="py-3 pr-4 font-medium">Local</th>
                <th className="py-3 pr-4 font-medium">Tamanho</th>
                <th className="py-3 pr-4 font-medium">Temp.</th>
                {podeEditar && <th className="py-3 font-medium" aria-label="Ações" />}
              </tr>
            </thead>
            <tbody>
              {racks.map((rack) => (
                <tr key={rack.id} className={`border-b last:border-0 hover:bg-muted/40 ${rack.ativo === false ? "bg-muted/40 text-muted-foreground" : ""}`}>
                  <td className={`py-3 pr-4 font-medium ${rack.ativo === false ? "" : "text-blue-600"}`}>
                    {rack.nome}
                    {rack.ativo === false && <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">Inativo</span>}
                  </td>
                  <td className="py-3 pr-4">{rack.localNome ?? "Não informado"}</td>
                  <td className="py-3 pr-4">{rack.tamanhoU}U</td>
                  <td className="py-3 pr-4">{rack.temperatura == null ? "Não informado" : `${rack.temperatura} °C`}</td>
                  {podeEditar && <td className="py-3">
                    <AcoesDaLinha
                      nome={rack.nome}
                      editarPara={`/configuracoes/editar-rack/${rack.id}`}
                      aoExcluir={() => void removerRack(rack)}
                    />
                  </td>}
                </tr>
              ))}
              {!carregando && racks.length === 0 && (
                <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">Nenhum rack cadastrado.</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

export default Infraestrutura;
