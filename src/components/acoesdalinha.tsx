import { Link } from "react-router-dom";
import { Pencil, Trash2 } from "lucide-react";

interface AcoesDaLinhaProps {
  nome: string;
  editarPara: string;
  aoExcluir: () => void;
  excluirDesabilitado?: boolean;
}

function AcoesDaLinha({ nome, editarPara, aoExcluir, excluirDesabilitado = false }: AcoesDaLinhaProps) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Link
        to={editarPara}
        aria-label={`Editar ${nome}`}
        className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
      >
        <Pencil size={14} />
        Editar
      </Link>
      {!excluirDesabilitado && <button
        type="button"
        onClick={aoExcluir}
        aria-label={`Excluir ${nome}`}
        className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
      >
        <Trash2 size={14} />
        Excluir
      </button>}
    </div>
  );
}

export default AcoesDaLinha;