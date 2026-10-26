import { Link, useNavigate, useParams } from "react-router-dom";
import Layout from "../components/layout";
import FormPatchPanel from "../components/formpatchpanel";
import { useEquipamentos } from "../components/equipamentoscontexto";

function EditarPatch() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { patchPanels, salvarPatchPanel, carregando, erroCarregamento } = useEquipamentos();

  const equipamento = patchPanels.find((p) => p.id === id);
  const voltar = () => navigate("/configuracoes", { state: { aba: "equipamentos" } });

  if (carregando) return <div><Layout Titulo="Editar Patch Panel" descricao="Carregando dados do banco" /><p className="p-5" role="status">Carregando...</p></div>;
  if (erroCarregamento) return <div><Layout Titulo="Editar Patch Panel" descricao="Falha ao carregar os dados" /><p className="p-5 text-sm text-red-600" role="alert">{erroCarregamento}</p></div>;

  if (!equipamento || !id) {
    return (
      <div>
        <Layout Titulo="Editar Patch Panel" descricao="Patch panel não encontrado" />
        <div className="p-5 text-sm">
          Este patch panel não existe (ou foi excluído).{" "}
          <Link to="/configuracoes" state={{ aba: "equipamentos" }} className="text-blue-600 underline">
            Voltar para Configurações
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Layout Titulo={`Editar ${equipamento.nome}`} descricao="Altere os dados e visualize o painel de portas" />
      <div className="p-5">
        <FormPatchPanel
          key={equipamento.id}
          inicial={equipamento}
          aoSalvar={async (dados) => {
            const resultado = await salvarPatchPanel(dados, id);
            if (resultado.ok) voltar();
            return resultado;
          }}
          aoCancelar={voltar}
        />
      </div>
    </div>
  );
}

export default EditarPatch;