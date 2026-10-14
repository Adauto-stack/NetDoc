import {
  Network,
  PlugZap,
  Router,
  StretchHorizontal,
  CircleCheck,
  CircleX,
  SquareCheckBig,
} from "lucide-react";

import CardInfo from "../components/cardinf";
import ChartOcupacaoPortas from "../components/chartocupacaoportas";
import ChartCategoriasCabo from "../components/chartcategoriascabo";
import TabelaInventario from "../components/tabelainventario";
import Layout from "../components/layout";

function Dashboard() {
  return (
    <div className="w-full space-y-4 p-2 sm:p-4">
      <Layout
        Titulo="Dashboard"
        descricao="Informações gerais sobre o inventário de rede"
      />

      {/* Indicadores principais */}
      <div className="grid grid-cols-1 gap-4 px-3 py-4 sm:grid-cols-2 sm:px-4 xl:grid-cols-4">
        <CardInfo
          responsivo
          icon={<Network size={24} />}
          tittle="Pontos de Rede"
          number={96}
          info="Informações sobre os pontos de rede"
        />

        <CardInfo
          responsivo
          icon={<PlugZap size={24} />}
          tittle="Pontos de Energia"
          number={96}
          info="Informações sobre os pontos de energia"
        />

        <CardInfo
          responsivo
          icon={<Router size={24} />}
          tittle="Switches"
          number={96}
          info="Informações sobre os switches"
        />

        <CardInfo
          responsivo
          icon={<StretchHorizontal size={24} />}
          tittle="Racks"
          number={96}
          info="Informações sobre os racks"
        />
      </div>

      {/* Indicadores de certificação */}
      <div className="grid grid-cols-1 gap-4 px-3 sm:grid-cols-2 sm:px-4 xl:grid-cols-3">
        <CardInfo
          responsivo
          icon={<CircleCheck size={24} />}
          tittle="Testes corretos"
          number={96}
          info="Informações sobre os testes de certificação"
        />

        <CardInfo
          responsivo
          icon={<CircleX size={24} />}
          tittle="Testes falhos"
          number={96}
          info="Informações sobre as falhas dos testes de certificação"
        />

        <CardInfo
          responsivo
          icon={<SquareCheckBig size={24} />}
          tittle="Conformidade"
          number={96}
          info="96 pendentes"
        />
      </div>

      {/* Gráficos */}
      <div className="grid min-w-0 grid-cols-1 gap-4 px-3 py-4 sm:px-4 lg:grid-cols-2">
        <div className="min-w-0">
          <ChartOcupacaoPortas />
        </div>

        <div className="min-w-0">
          <ChartCategoriasCabo />
        </div>
      </div>

      {/* Inventário */}
      <div className="w-full min-w-0 px-3 pb-4 sm:px-4">
        <TabelaInventario />
      </div>
    </div>
  );
}

export default Dashboard;