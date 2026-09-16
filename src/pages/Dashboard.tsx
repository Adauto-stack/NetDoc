import { Button } from "../components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import SearchBar  from "@/components/searchbar";
import { Network } from 'lucide-react';
import  CardInfo from "../components/cardinf";
import { PlugZap } from 'lucide-react';
import { Router } from 'lucide-react';
import { StretchHorizontal } from 'lucide-react';
import { CircleCheck } from 'lucide-react';
import { CircleX } from 'lucide-react';
import { SquareCheckBig } from 'lucide-react';
import ChartOcupacaoPortas from "../components/chartocupacaoportas";
import ChartCategoriasCabo from "../components/chartcategoriascabo";
import TabelaInventario from "../components/tabelainventario";
import Layout from "../components/layout";
function Dashboard() {
  return (
    <div>
      <Layout Titulo="Dashboard" descricao="Informações gerais sobre o inventário de rede"/>
      <div className="flex flex-row items-center">
        <CardInfo icon={<Network className="text-muted-foreground ml-3  "strokeWidth={3} size={24} />} tittle="Pontos de Rede" number={96} info="Informações sobre os pontos de rede" />
        <CardInfo icon={<PlugZap className="text-muted-foreground ml-3  "strokeWidth={3} size={24} />} tittle="Pontos de Energia" number={96} info="Informações sobre os pontos de energia" />
        <CardInfo icon={<Router className="text-muted-foreground ml-3  "strokeWidth={3} size={24} />} tittle="Switches" number={96} info="Informações sobre os switches" />
        <CardInfo icon={<StretchHorizontal className="text-muted-foreground ml-3  "strokeWidth={3} size={24} />} tittle="Racks" number={96} info="Informações sobre os racks" />
        
      </div>
      <div className="flex flex-row items-center">
        <CardInfo icon={<CircleCheck className="text-muted-foreground ml-3  "strokeWidth={3} size={24} />} tittle="Testes corretos" number={96} info="Informações sobre os testes de certificação" />
        <CardInfo icon={<CircleX className="text-muted-foreground ml-3  "strokeWidth={3} size={24} />} tittle="Testes falhos" number={96} info="Informações sobre as falhas dos testes de certificação" />
        <CardInfo icon={<SquareCheckBig className="text-muted-foreground ml-3  "strokeWidth={3} size={24} />} tittle="Conformidade" number={96} info="96 pendentes" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-5">
        <ChartOcupacaoPortas />
        <ChartCategoriasCabo />
      </div>
      <TabelaInventario/>

    </div>
  );
}

export default Dashboard;