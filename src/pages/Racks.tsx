import Layout from "../components/layout";
import RackGrid from "../components/rackgrid";

function Racks() {
  return (
    <div>
      <Layout Titulo="Racks" descricao="Infraestrutura física por andar" />
      <RackGrid />
    </div>
  );
}

export default Racks;