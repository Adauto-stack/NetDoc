import Layout from "../components/layout";
import SwitchTable from "../components/switchtable";

function Switches() {
  return (
    <div className="w-full space-y-4 p-2 sm:p-4">
      <Layout Titulo="Switches" descricao="Equipamentos de comutação e ocupação de portas" />
      <div className="w-full min-w-0 px-2 pb-4 sm:px-0">
        <SwitchTable />
      </div>
    </div>
  );
}

export default Switches;