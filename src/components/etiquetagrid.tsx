import EtiquetaCard from "./etiquetacard";
import { useInventario } from "./useinventario";
import EstadoVazio from "./estadovazio";

function EtiquetaGrid() {
  const { etiquetas } = useInventario();

  if (etiquetas.length === 0) {
    return <EstadoVazio mensagem="Nenhum ponto de rede cadastrado para gerar etiquetas." aba="rede" />;
  }

  return (
    <div className="print-area grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {etiquetas.map((etiqueta) => (
        <EtiquetaCard key={etiqueta.ponto} {...etiqueta} />
      ))}
    </div>
  );
}

export default EtiquetaGrid;