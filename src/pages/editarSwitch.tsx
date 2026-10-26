import { Link, useNavigate, useParams } from "react-router-dom";
import Layout from "../components/layout";
import FormSwitch from "@/components/formswitch";
import { useEquipamentos } from "@/components/equipamentoscontexto";

function EditarSwitch() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { switches, salvarSwitch, carregando, erroCarregamento } = useEquipamentos();

  const equipamento = switches.find((s) => s.id === id);
  const voltar = () => navigate("/configuracoes", { state: { aba: "equipamentos" } });

  if (carregando) return <div><Layout Titulo="Editar Switch" descricao="Carregando dados do banco" /><p className="p-5" role="status">Carregando...</p></div>;
  if (erroCarregamento) return <div><Layout Titulo="Editar Switch" descricao="Falha ao carregar os dados" /><p className="p-5 text-sm text-red-600" role="alert">{erroCarregamento}</p></div>;

  if (!equipamento || !id) {
    return (
      <div>
        <Layout Titulo="Editar Switch" descricao="Switch não encontrado" />
        <div className="p-5 text-sm">
          Este switch não existe (ou foi excluído).{" "}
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
        <FormSwitch
          key={equipamento.id}
          inicial={equipamento}
          aoSalvar={async (dados) => {
            const resultado = await salvarSwitch(dados, id);
            if (resultado.ok) voltar();
            return resultado;
          }}
          aoCancelar={voltar}
        />
      </div>
    </div>
  );
}

export default EditarSwitch;