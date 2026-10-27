import { useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import BotaoAdicionar from "../components/botaoadicionar";
import { formatarData } from "../components/testesadmindata";
import ResultadoBadge from "../components/resultadobadge";
import { useAuth } from "../components/useauth";
import { useEquipamentos } from "../components/equipamentoscontexto";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

function Qualidade() {
  const { usuario } = useAuth();
  const { testes, carregando, excluirTeste } = useEquipamentos();
  const [erro, setErro] = useState<string | null>(null);
  const podeEditar = usuario?.cargo === "administrador" || usuario?.cargo === "gerente";
  async function remover(id: string) {
    if (!window.confirm(`Excluir o laudo ${id}? Essa ação não pode ser desfeita.`)) return;
    setErro(null);
    const resultado = await excluirTeste(id);
    if (!resultado.ok) setErro(resultado.erros.geral ?? "Não foi possível excluir o laudo.");
  }

  return (
    <Card className="p-6">
      <CardHeader className="p-0 mb-4 flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle>Testes de Certificação</CardTitle>
          <CardDescription>
            {testes.length} laudos registrados no banco
          </CardDescription>
        </div>
        {podeEditar && <BotaoAdicionar to="/configuracoes/adicionar-teste" label="Adicionar teste" />}
      </CardHeader>

      <CardContent className="p-0 overflow-x-auto">
        {erro && <p role="alert" className="mb-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">{erro}</p>}
        {carregando ? <p className="py-6 text-center text-sm text-muted-foreground">Carregando laudos...</p> : !testes.length ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Nenhum teste de certificação cadastrado.</p>
        ) : <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground uppercase border-b">
              <th className="py-3 pr-4 font-medium">Laudo</th>
              <th className="py-3 pr-4 font-medium">Ponto</th>
              <th className="py-3 pr-4 font-medium">Norma</th>
              <th className="py-3 pr-4 font-medium">Next</th>
              <th className="py-3 pr-4 font-medium">Atenuação</th>
              <th className="py-3 pr-4 font-medium">Data</th>
              <th className="py-3 pr-4 font-medium">Técnico</th>
              <th className="py-3 pr-4 font-medium">Resultado</th>
              {podeEditar && <th className="py-3 pr-4 text-right font-medium">Ações</th>}
            </tr>
          </thead>
          <tbody>
            {testes.map((teste) => (
              <tr key={teste.id} className="border-b last:border-0 hover:bg-muted/40">
                <td className="py-3 pr-4 font-medium text-blue-600">{teste.id}</td>
                <td className="py-3 pr-4">{teste.pontoId}</td>
                <td className="py-3 pr-4">{teste.norma}</td>
                <td className="py-3 pr-4">{Number(teste.next).toFixed(1)} dB</td>
                <td className="py-3 pr-4">{Number(teste.atenuacao).toFixed(1)} dB</td>
                <td className="py-3 pr-4">{formatarData(teste.data)}</td>
                <td className="py-3 pr-4">{teste.tecnico}</td>
                <td className="py-3 pr-4">
                  <ResultadoBadge resultado={teste.resultado} />
                </td>
                {podeEditar && <td className="py-3 pr-4 text-right">
                  <Button variant="ghost" size="icon" aria-label={`Excluir laudo ${teste.id}`} onClick={() => void remover(teste.id)}>
                    <Trash2 size={16} />
                  </Button>
                </td>}
              </tr>
            ))}
          </tbody>
        </table>}
      </CardContent>
    </Card>
  );
}

export default Qualidade;