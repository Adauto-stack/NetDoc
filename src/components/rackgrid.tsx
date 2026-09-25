import RackCard from "./rackcard";
import { racks } from "./rackdata";

function RackGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-5">
      {racks.map((rack) => (
        <RackCard key={rack.id} {...rack} />
      ))}
    </div>
  );
}

export default RackGrid;