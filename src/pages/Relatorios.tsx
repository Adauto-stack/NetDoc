import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { avancoInstalacao, documentos } from "@/components/relatoriosdata";
import { AvancoInstalacaoChart } from "@/components/avancoinstalacaochart";
import { DocumentosLista } from "@/components/documentoslista";

export default function Relatorios() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Relatórios</h1>
          <p className="text-sm text-muted-foreground">Acompanhamento do projeto e exportações</p>
        </div>
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Buscar ponto..." className="pl-9" />
        </div>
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