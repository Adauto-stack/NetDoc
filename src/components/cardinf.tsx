
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

interface CardInfoProps {
  icon: ReactNode;
  tittle: string;
  number: string | number;
  info: string;
  responsivo?: boolean;
}

function CardInfo({
  icon,
  tittle,
  number,
  info,
  responsivo = false,
}: CardInfoProps) {
  return (
    <div>
      <Card className={responsivo ? "relative m-0 h-37 w-full min-w-0" : "relative m-5 h-37 w-96"}>
        <h3 className="ml-4 mt-0 p-1 font-sans text-2xl font-bold text-muted-foreground">
          {tittle}
        </h3>

        <h3 className="ml-5 text-3xl font-bold">
          {number}
        </h3>

        <h3 className="ml-4 mt-0 font-sans text-sm text-muted-foreground">
          {info}
        </h3>

        <div className="absolute right-4 top-4">
          <Card className="flex h-12 w-12 items-center justify-center bg-blue-100">
            {icon}
          </Card>
        </div>
      </Card>
    </div>
  );
}

export default CardInfo;
