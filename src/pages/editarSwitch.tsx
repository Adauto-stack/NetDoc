import { Link, useNavigate, useParams } from "react-router-dom";
import Layout from "../components/layout";
import FormSwitch from "@/components/formswitch";
import { useEquipamentos } from "@/components/equipamentoscontexto";

function EditarSwitch() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { switches, salvarSwitch } = useEquipamentos();

  const equipamento = switches.find((s) => s.id === id);
  const voltar = () => navigate("/configuracoes", { state: { aba: "equipamentos" } });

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
          aoSalvar={(dados) => {
            const resultado = salvarSwitch(dados, id);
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