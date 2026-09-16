
import { Card } from "@/components/ui/card";
import { CirclePlus } from "lucide-react";
import { useNavigate } from "react-router-dom";
interface CardConfiProps {
  tittle: string;
  description: string;
  icon: React.ReactNode;
  onClick?: () => void;
}
function CardConfi({tittle, description, icon, onClick}: CardConfiProps) {
  return (
    <div>


      <div className="p-6">
        <Card className="w-64 cursor-pointer rounded-xl border p-5 shadow-sm transition hover:shadow-md" onClick={onClick}>
          
         

          <h3 className="mt-4 text-sm font-semibold ">
            {tittle}
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            {description}
          </p>
          <Card className="h-12 w-12 bg-blue-100 flex flex-col items-center justify-center ml-auto ">{icon}</Card>
       

        </Card>
      </div>
    </div>
  );
}

export default CardConfi;