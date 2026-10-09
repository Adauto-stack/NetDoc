import { Link } from "react-router-dom";
import { Plus } from "lucide-react";

interface BotaoAdicionarProps {
  to: string;
  label: string;
}

// Botão de ação principal dos painéis de Configurações (leva ao formulário de cadastro)
function BotaoAdicionar({ to, label }: BotaoAdicionarProps) {
  return (
    <Link
      to={to}
      className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
    >
      <Plus size={16} strokeWidth={2.5} />
      {label}
    </Link>
  );
}

export default BotaoAdicionar;