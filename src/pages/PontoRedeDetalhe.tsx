import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Layout from "../components/layout";
import { useEquipamentos } from "../components/equipamentoscontexto";
import { DetalhePontoSelecionado } from "../components/detalhesinfraestrutura";

function PontoRedeDetalhe() {
  const { id } = useParams<{ id: string }>();
  const { pontos, carregando, erroCarregamento } = useEquipamentos();
  const ponto = pontos.find((item) => item.dbId === id || item.id === id);

  return (
    <div>
      <Layout Titulo="Informações do ponto de rede" descricao="Detalhes do ponto identificado pela etiqueta" />
      <div className="space-y-5 p-5">
        <Link
          to="/pontos-de-rede"
          className="inline-flex h-8 items-center gap-2 rounded-lg border border-input px-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <ArrowLeft size={16} /> Voltar aos pontos de rede
        </Link>

        {carregando && <p role="status" className="text-sm text-muted-foreground">Carregando informações do ponto...</p>}
        {erroCarregamento && <p role="alert" className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">{erroCarregamento}</p>}

        {!carregando && !ponto && (
          <p className="rounded-xl border p-6 text-sm text-muted-foreground">
            O ponto solicitado não foi encontrado. Ele pode ter sido excluído ou o link da etiqueta pode estar desatualizado.
          </p>
        )}

        {ponto && (
          <DetalhePontoSelecionado ponto={ponto} />
        )}
      </div>
    </div>
  );
}

export default PontoRedeDetalhe;
