import Layout from "../components/layout";
import PontosDeRedeTable from "../components/pontosderedetable";

function PontosDeRede() {
  return (
    <div>
      <Layout Titulo="Pontos de Rede" descricao="Inventário e mapeamento ponto a ponto" />
      <PontosDeRedeTable />
    </div>
  );
}

export default PontosDeRede;