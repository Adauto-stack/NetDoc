import {
  Network,
  Rows3,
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
import { useInventario } from "../components/useinventario";

function Dashboard() {
  // Todos os números abaixo são calculados a partir do que foi cadastrado em Configurações
  const { resumo } = useInventario();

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
          number={resumo.pontos.total}
          info={`${resumo.pontos.ativos} com status Ativo`}
        />

        <CardInfo
          responsivo
          icon={<Rows3 size={24} />}
          tittle="Patch Panels"
          number={resumo.patchPanels.total}
          info={`${resumo.patchPanels.portasDocumentadas} de ${resumo.patchPanels.portasTotal} portas com ponto documentado`}
        />

        <CardInfo
          responsivo
          icon={<Router size={24} />}
          tittle="Switches"
          number={resumo.switches.total}
          info={`${resumo.switches.online} com status Online`}
        />

        <CardInfo
          responsivo
          icon={<StretchHorizontal size={24} />}
          tittle="Racks"
          number={resumo.racks.total}
          info={`${resumo.racks.equipamentos} equipamentos cadastrados`}
        />
      </div>

      {/* Indicadores de certificação */}
      <div className="grid grid-cols-1 gap-4 px-3 sm:grid-cols-2 sm:px-4 xl:grid-cols-3">
        <CardInfo
          responsivo
          icon={<CircleCheck size={24} />}
          tittle="Testes corretos"
          number={resumo.laudos.aprovados}
          info={`de ${resumo.laudos.realizados} laudos registrados`}
        />

        <CardInfo
          responsivo
          icon={<CircleX size={24} />}
          tittle="Testes falhos"
          number={resumo.laudos.reprovados}
          info={`de ${resumo.laudos.realizados} laudos registrados`}
        />

        <CardInfo
          responsivo
          icon={<SquareCheckBig size={24} />}
          tittle="Conformidade"
          number={resumo.conformidade.certificados}
          info={`pontos com último laudo aprovado · ${resumo.conformidade.semLaudo} sem laudo`}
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