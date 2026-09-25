import { FileSpreadsheet, FileText } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Documento } from "./relatoriosdata";

// Retorna o ícone adequado de acordo com o tipo do documento
export function getIconePorTipo(tipo: Documento["tipo"]): LucideIcon {
  switch (tipo) {
    case "XLSX":
      return FileSpreadsheet;
    default:
      return FileText;
  }
}