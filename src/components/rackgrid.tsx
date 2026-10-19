import RackCard from "./rackcard";
import { useInventario } from "./useinventario";
import EstadoVazio from "./estadovazio";

function RackGrid() {
  const { racks } = useInventario();

  if (racks.length === 0) {
    return (
      <div className="p-5">
        <EstadoVazio mensagem="Nenhum rack cadastrado." aba="infraestrutura" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-5">
      {racks.map((rack) => (
        <RackCard key={rack.id} {...rack} />
      ))}
    </div>
  );
}

export default RackGrid;