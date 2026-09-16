import Layout from "../components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CirclePlus } from 'lucide-react';
import { MapPinPlus } from 'lucide-react';
import CardConfi from "@/components/cardConfi";
function Configuracoes() {
  return (
    <div>
      <Layout
        Titulo="Configurações"
        descricao="Informações sobre as configurações"
      />
      <div>
        <CardConfi tittle="Adicionar cabo de rede" description="Cadastre um novo cabo de rede" icon={<CirclePlus className="h-19 w-19" />} />
      </div>
    </div>
  );
}

export default Configuracoes;