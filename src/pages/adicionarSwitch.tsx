import { useNavigate } from "react-router-dom";
import Layout from "../components/layout";
import FormSwitch from "../components/formswitch";
import { useEquipamentos } from "@/components/equipamentoscontexto";

function AdicionarSwitch() {
  const navigate = useNavigate();
  const { salvarSwitch } = useEquipamentos();

  const voltar = () => navigate("/configuracoes", { state: { aba: "equipamentos" } });

  return (
    <div>
      <Layout Titulo="Adicionar Switch" descricao="Cadastre um novo switch na rede" />
      <div className="p-5">
        <FormSwitch
          aoSalvar={(dados) => {
            const resultado = salvarSwitch(dados);
            if (resultado.ok) voltar();
            return resultado;
          }}
          aoCancelar={voltar}
        />
      </div>
    </div>
  );
}

export default AdicionarSwitch;