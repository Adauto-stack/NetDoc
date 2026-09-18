import Layout from "../components/layout";
import SwitchTable from "../components/switchtable";

function Switches() {
  return (
    <div>
      <Layout Titulo="Switches" descricao="Equipamentos de comutação e ocupação de portas" />
      <SwitchTable />
    </div>
  );
}

export default Switches;