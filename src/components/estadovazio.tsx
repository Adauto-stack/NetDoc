import { Link } from "react-router-dom";

interface EstadoVazioProps {
  mensagem: string;
  aba: "infraestrutura" | "equipamentos" | "rede" | "qualidade";
}

// Mostrado quando ainda não há nada cadastrado (em vez de uma tabela ou gráfico vazio)
function EstadoVazio({ mensagem, aba }: EstadoVazioProps) {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
      {mensagem}{" "}
      <Link to="/configuracoes" state={{ aba }} className="text-blue-600 underline">
        Ir para Configurações
      </Link>
    </div>
  );
}

export default EstadoVazio;