import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
import EtiquetaGrid from "./etiquetagrid";

function EtiquetaPainel() {
  return (
    <Card className="p-6 m-5">
      <CardHeader className="no-print p-0 mb-6 flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle>Pré-visualização de etiquetas</CardTitle>
          <CardDescription>Formato: PONTO / PATCH PANEL-PORTA / SWITCH-PORTA</CardDescription>
        </div>

        <Button onClick={() => window.print()}>
          <Printer size={16} className="mr-2" />
          Imprimir
        </Button>
      </CardHeader>

      <EtiquetaGrid />
    </Card>
  );
}

export default EtiquetaPainel;