import { Link, useNavigate, useParams } from "react-router-dom";
import Layout from "../components/layout";
import FormPonto from "../components/formponto";
import { useEquipamentos } from "../components/equipamentoscontexto";

function EditarPonto() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { pontos, salvarPonto } = useEquipamentos();

  const ponto = pontos.find((p) => p.id === id);
  const voltar = () => navigate("/configuracoes", { state: { aba: "rede" } });

  if (!ponto) {
    return (
      <div>
        <Layout Titulo="Editar Ponto de Rede" descricao="Ponto não encontrado" />
        <div className="p-5 text-sm">
          Este ponto não existe (ou foi excluído).{" "}
          <Link to="/configuracoes" state={{ aba: "rede" }} className="text-blue-600 underline">
            Voltar para Configurações
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Layout Titulo={`Editar ${ponto.id}`} descricao="Altere os dados e as portas do ponto" />
      <div className="p-5">
        <FormPonto
          key={ponto.id}
          inicial={ponto}
          aoSalvar={(dados) => {
            const resultado = salvarPonto(dados, "editar");
            if (resultado.ok) voltar();
            return resultado;
          }}
          aoCancelar={voltar}
        />
      </div>
    </div>
  );
}

export default EditarPonto;