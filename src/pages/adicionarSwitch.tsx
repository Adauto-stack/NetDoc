import { useNavigate } from "react-router-dom";
import Layout from "../components/layout";
import FormSwitch from "../components/formswitch";
import { useEquipamentos } from "@/components/equipamentoscontexto";

function AdicionarSwitch() {
  const navigate = useNavigate();
  const { salvarSwitch, carregando, erroCarregamento } = useEquipamentos();

  const voltar = () => navigate("/configuracoes", { state: { aba: "equipamentos" } });

  return (
    <div>
      <Layout Titulo="Adicionar Switch" descricao="Cadastre um novo switch na rede" />
      <div className="p-5">
        {carregando && <p role="status">Carregando dados do banco...</p>}
        {erroCarregamento && <p role="alert" className="text-sm text-red-600">{erroCarregamento}</p>}
        {!carregando && !erroCarregamento && (
        <FormSwitch
          aoSalvar={async (dados) => {
            const resultado = await salvarSwitch(dados);
            if (resultado.ok) voltar();
            return resultado;
          }}
          aoCancelar={voltar}
        />
        )}
      </div>
    </div>
  );
}

export default AdicionarSwitch;