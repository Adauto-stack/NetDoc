import { useState } from "react";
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
  const [menuImpressaoAberto, setMenuImpressaoAberto] = useState(false);
  const [modoSelecao, setModoSelecao] = useState<"unica" | "multiplas" | null>(null);
  const [etiquetasSelecionadas, setEtiquetasSelecionadas] = useState<Set<string>>(new Set());

  function selecionarModo(modo: "unica" | "multiplas") {
    setModoSelecao(modo);
    setEtiquetasSelecionadas(new Set());
    setMenuImpressaoAberto(false);
  }

  function alternarSelecao(id: string) {
    setEtiquetasSelecionadas((atuais) => {
      if (modoSelecao === "unica") return new Set([id]);
      const novas = new Set(atuais);
      if (novas.has(id)) novas.delete(id);
      else novas.add(id);
      return novas;
    });
  }

  function imprimirSelecionadas() {
    if (etiquetasSelecionadas.size === 0) return;
    window.print();
  }

  function imprimirTodas() {
    setModoSelecao(null);
    setEtiquetasSelecionadas(new Set());
    setMenuImpressaoAberto(false);
    window.setTimeout(() => window.print(), 0);
  }

  return (
    <Card className="p-6 m-5">
      <CardHeader className="no-print p-0 mb-6 flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle>Pré-visualização de etiquetas</CardTitle>
          <CardDescription>Formato: PONTO / PATCH PANEL-PORTA / SWITCH-PORTA</CardDescription>
          {modoSelecao && (
            <CardDescription className="mt-2">
              {modoSelecao === "unica" ? "Selecione uma etiqueta." : "Selecione uma ou mais etiquetas."}
              {etiquetasSelecionadas.size > 0 && ` ${etiquetasSelecionadas.size} selecionada(s).`}
            </CardDescription>
          )}
        </div>

        <div className="relative flex flex-wrap items-center justify-end gap-2">
          {modoSelecao && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={imprimirSelecionadas}
                disabled={etiquetasSelecionadas.size === 0}
              >
                <Printer size={16} className="mr-2" />
                Imprimir seleção
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setModoSelecao(null);
                  setEtiquetasSelecionadas(new Set());
                }}
              >
                Cancelar
              </Button>
            </>
          )}
          <Button type="button" onClick={() => setMenuImpressaoAberto((aberto) => !aberto)} aria-expanded={menuImpressaoAberto}>
            <Printer size={16} className="mr-2" />
            Imprimir
          </Button>
          {menuImpressaoAberto && (
            <div className="absolute right-0 top-full z-30 mt-2 w-72 rounded-lg border bg-popover p-2 text-popover-foreground shadow-lg">
              <button
                type="button"
                className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-accent"
                onClick={() => selecionarModo("unica")}
              >
                <span className="block font-medium">Imprimir só uma</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">Escolha uma etiqueta antes de imprimir.</span>
              </button>
              <button
                type="button"
                className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-accent"
                onClick={() => selecionarModo("multiplas")}
              >
                <span className="block font-medium">Selecionar mais de uma</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">Escolha várias etiquetas ou selecione todas.</span>
              </button>
              <button
                type="button"
                className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-accent"
                onClick={() => {
                  imprimirTodas();
                }}
              >
                <span className="block font-medium">Imprimir todos</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">Imprime todas as etiquetas cadastradas.</span>
              </button>
            </div>
          )}
        </div>
      </CardHeader>

      <EtiquetaGrid
        modoSelecao={modoSelecao}
        selecionadas={etiquetasSelecionadas}
        aoAlternarSelecao={alternarSelecao}
        aoSelecionarTodas={(ids) => setEtiquetasSelecionadas(new Set(ids))}
      />
    </Card>
  );
}

export default EtiquetaPainel;