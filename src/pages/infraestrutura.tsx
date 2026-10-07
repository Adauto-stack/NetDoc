import { Link } from "react-router-dom";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { locais } from "@/components/locaisdata";
import { racksAdmin } from "@/components/racksadmindata";

function nomeDoLocal(localId: string) {
  return locais.find((local) => local.id === localId)?.nome ?? "—";
}

function Infraestrutura() {
  return (
    <div className="space-y-6">
      {/* Locais */}
      <Card className="p-6">
        <CardHeader className="p-0 mb-4 flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Locais</CardTitle>
            <CardDescription>Ambientes da escola por onde a rede passa</CardDescription>
          </div>
          <Button asChild>
            <Link to="/configuracoes/adicionar-local">
              <Plus size={16} className="mr-2" />
              Adicionar local
            </Link>
          </Button>
        </CardHeader>

        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground uppercase border-b">
                <th className="py-3 pr-4 font-medium">Nome</th>
                <th className="py-3 pr-4 font-medium">Bloco</th>
                <th className="py-3 pr-4 font-medium">Descrição</th>
              </tr>
            </thead>
            <tbody>
              {locais.map((local) => (
                <tr key={local.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="py-3 pr-4 font-medium">{local.nome}</td>
                  <td className="py-3 pr-4">{local.bloco}</td>
                  <td className="py-3 pr-4 text-muted-foreground">{local.descricao || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Racks */}
      <Card className="p-6">
        <CardHeader className="p-0 mb-4 flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Racks</CardTitle>
            <CardDescription>Racks físicos instalados na escola</CardDescription>
          </div>
          <Button asChild>
            <Link to="/configuracoes/adicionar-rack">
              <Plus size={16} className="mr-2" />
              Adicionar rack
            </Link>
          </Button>
        </CardHeader>

        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground uppercase border-b">
                <th className="py-3 pr-4 font-medium">Nome</th>
                <th className="py-3 pr-4 font-medium">Local</th>
                <th className="py-3 pr-4 font-medium">Tamanho</th>
                <th className="py-3 pr-4 font-medium">Temp.</th>
              </tr>
            </thead>
            <tbody>
              {racksAdmin.map((rack) => (
                <tr key={rack.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="py-3 pr-4 font-medium text-blue-600">{rack.nome}</td>
                  <td className="py-3 pr-4">{nomeDoLocal(rack.localId)}</td>
                  <td className="py-3 pr-4">{rack.tamanhoU}U</td>
                  <td className="py-3 pr-4">{rack.temperatura} °C</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

export default Infraestrutura;