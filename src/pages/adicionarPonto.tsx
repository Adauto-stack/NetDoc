import { useNavigate } from "react-router-dom";
import Layout from "../components/layout";
import FormPonto from "../components/formponto";
import { useEquipamentos } from "../components/equipamentoscontexto";

function AdicionarPonto() {
  const navigate = useNavigate();
  const { salvarPonto } = useEquipamentos();

  const voltar = () => navigate("/configuracoes", { state: { aba: "rede" } });

  return (
    <div>
      <Layout
        Titulo="Adicionar Ponto de Rede"
        descricao="Cadastre o ponto e escolha a porta do switch e a do patch panel"
      />
      <div className="p-5">
        <FormPonto
          aoSalvar={(dados) => {
            const resultado = salvarPonto(dados, "criar");
            if (resultado.ok) voltar();
            return resultado;
          }}
          aoCancelar={voltar}
        />
      </div>
    </div>
  );
}

export default AdicionarPonto;