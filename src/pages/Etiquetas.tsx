import Layout from "../components/layout";
import EtiquetaPainel from "../components/etiquetapainel";

function Etiquetas() {
  return (
    <div>
      <Layout Titulo="Etiquetas" descricao="Identificação conforme padrão TIA-606" />
      <EtiquetaPainel />
    </div>
  );
}

export default Etiquetas;