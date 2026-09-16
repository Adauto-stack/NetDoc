import Layout from "@/components/layout";
import { Card } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
function AdicionarPonto(){
    const navigate = useNavigate();
    return(
        <div>
            <Layout Titulo="Adicionar Ponto" descricao="Cadastre um novo ponto de rede" />
            <Card onClick={() => navigate("/configuracoes")} className="w-32 cursor-pointer rounded-xl border p-5 shadow-sm transition hover:shadow-md">
                <h3>Voltar</h3>
            </Card>

            
        </div>
    )
}
export default AdicionarPonto;