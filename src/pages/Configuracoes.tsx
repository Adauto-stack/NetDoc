import Layout from "../components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CirclePlus } from 'lucide-react';
import { MapPinPlus } from 'lucide-react';
import CardConfi from "@/components/cardConfi";
import { useNavigate } from "react-router-dom";
function Configuracoes() {
  const navigate = useNavigate();
  return (
    <div>
      <Layout
        Titulo="Configurações"
        descricao="Informações sobre as configurações"
      />
      <div>
        <CardConfi tittle="Adicionar ponto de rede" description="Cadastre um novo ponto de rede" icon={<CirclePlus className="h-19 w-19" />} onClick={() => navigate("/adicionarPonto")} />
      </div>
    </div>
  );
}

export default Configuracoes;