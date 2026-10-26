import { useNavigate } from "react-router-dom";
import Layout from "../components/layout";
import FormPatchPanel from "@/components/formpatchpanel";
import { useEquipamentos } from "../components/equipamentoscontexto";

function AdicionarPatch() {
  const navigate = useNavigate();
  const { salvarPatchPanel, carregando, erroCarregamento } = useEquipamentos();

  const voltar = () => navigate("/configuracoes", { state: { aba: "equipamentos" } });

  return (
    <div>
      <Layout Titulo="Adicionar Patch Panel" descricao="Cadastre um novo patch panel" />
      <div className="p-5">
        {carregando && <p role="status">Carregando dados do banco...</p>}
        {erroCarregamento && <p role="alert" className="text-sm text-red-600">{erroCarregamento}</p>}
        {!carregando && !erroCarregamento && (
        <FormPatchPanel
          aoSalvar={async (dados) => {
            const resultado = await salvarPatchPanel(dados);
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

export default AdicionarPatch;