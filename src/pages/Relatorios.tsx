
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { avancoInstalacao, documentos } from "@/components/relatoriosdata";
import { AvancoInstalacaoChart } from "@/components/avancoinstalacaochart";
import { DocumentosLista } from "@/components/documentoslista";
import Layout from "../components/layout";

export default function Relatorios() {
  return (
    <div className="space-y-6">
      <div className="w-full space-y-4 p-2 sm:p-4">
        <Layout Titulo="Relatórios" descricao="Acompanhamento do projeto e exportações" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Avanço da instalação</CardTitle>
          <CardDescription>Pontos instalados x certificados por semana</CardDescription>
        </CardHeader>
        <CardContent>
          <AvancoInstalacaoChart dados={avancoInstalacao} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Documentos disponíveis</CardTitle>
          <CardDescription>Exportações do projeto</CardDescription>
        </CardHeader>
        <CardContent>
          <DocumentosLista documentos={documentos} />
        </CardContent>
      </Card>
    </div>
  );
}