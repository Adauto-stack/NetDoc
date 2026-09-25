import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import type { Documento } from "./relatoriosdata";
import { getIconePorTipo } from "./relatoriosutils";

interface DocumentoCardProps {
  documento: Documento;
}

export function DocumentoCard({ documento }: DocumentoCardProps) {
  const Icone = getIconePorTipo(documento.tipo);

  return (
    <div className="flex items-center justify-between py-4 border-b last:border-b-0">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icone className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-medium">{documento.nome}</p>
          <p className="text-xs text-muted-foreground">
            {documento.tipo} · {documento.dataExportacao}
          </p>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          // Trocar pela chamada de API/download real quando o backend estiver pronto
          console.log(`Baixando documento ${documento.id}`);
        }}
      >
        <Download className="mr-2 h-4 w-4" />
        Baixar
      </Button>
    </div>
  );
}