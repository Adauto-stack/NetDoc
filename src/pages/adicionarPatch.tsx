import { useNavigate } from "react-router-dom";
import Layout from "../components/layout";
import FormPatchPanel from "@/components/formpatchpanel";
import { useEquipamentos } from "../components/equipamentoscontexto";

function AdicionarPatch() {
  const navigate = useNavigate();
  const { salvarPatchPanel } = useEquipamentos();

  const voltar = () => navigate("/configuracoes", { state: { aba: "equipamentos" } });

  return (
    <div>
      <Layout Titulo="Adicionar Patch Panel" descricao="Cadastre um novo patch panel" />
      <div className="p-5">
        <FormPatchPanel
          aoSalvar={(dados) => {
            const resultado = salvarPatchPanel(dados);
            if (resultado.ok) voltar();
            return resultado;
          }}
          aoCancelar={voltar}
        />
      </div>
    </div>
  );
}

export default AdicionarPatch;