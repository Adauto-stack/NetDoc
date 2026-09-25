import type { Documento } from "./relatoriosdata";
import { DocumentoCard } from "./documentocard";

interface DocumentosListaProps {
  documentos: Documento[];
}

export function DocumentosLista({ documentos }: DocumentosListaProps) {
  return (
    <div className="flex flex-col">
      {documentos.map((documento) => (
        <DocumentoCard key={documento.id} documento={documento} />
      ))}
    </div>
  );
}