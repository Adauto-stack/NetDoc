import EtiquetaCard from "./etiquetacard";
import { etiquetas } from "./etiquetadata";

function EtiquetaGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {etiquetas.map((etiqueta) => (
        <EtiquetaCard key={etiqueta.ponto} {...etiqueta} />
      ))}
    </div>
  );
}

export default EtiquetaGrid;