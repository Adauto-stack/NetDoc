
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
    <Card
      className={`relative flex h-37 min-w-0 flex-col justify-between overflow-hidden p-4 sm:p-5 ${
        responsivo ? "w-full" : "m-5 w-96"
      }`}
    >
      <div className="flex min-w-0 items-start justify-between gap-3">
        <p className="min-w-0 truncate pt-1 text-sm font-semibold tracking-tight text-muted-foreground sm:text-base">
          {tittle}
        </p>

        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/10 bg-primary/10 text-primary">
          {icon}
        </span>
      </div>

      <p className="text-3xl font-semibold leading-none tracking-tight tabular-nums text-foreground sm:text-[2rem]">
        {number}
      </p>

      <p className="line-clamp-2 min-h-8 max-w-[95%] text-xs leading-relaxed text-muted-foreground">
        {info}
      </p>
    </Card>
  );
}

export default CardInfo;
