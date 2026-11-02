import { useLocation } from "react-router-dom";
import { Building2, Server, Network, ClipboardCheck, Laptop } from "lucide-react";
import Layout from "../components/layout";
import { Tabs, TabsList, TabsContent } from "@/components/ui/tabs";
import AbaConfiguracao from "../components/abaconfiguracao";
import Infraestrutura from "./infraestrutura";
import Equipamentos from "./equipamentos";
import Rede from "./rede";
import Qualidade from "./qualidade";
import Dispositivos from "./dispositivos";

function Configuracoes() {
  // Os formulários voltam pra cá indicando qual aba abrir (ex: "equipamentos")
  const location = useLocation();
  const abaInicial = location.state?.aba ?? "infraestrutura";

  return (
    <div>
      <Layout Titulo="Configurações" descricao="Painel do técnico de rede" />

      <div className="p-5">
        <Tabs defaultValue={abaInicial}>
          <TabsList className="h-auto w-full justify-start gap-6 rounded-none border-b bg-transparent p-0">
            <AbaConfiguracao value="infraestrutura" label="Infraestrutura" icon={Building2} />
            <AbaConfiguracao value="equipamentos" label="Equipamentos" icon={Server} />
            <AbaConfiguracao value="dispositivos" label="Dispositivos" icon={Laptop} />
            <AbaConfiguracao value="rede" label="Rede" icon={Network} />
            <AbaConfiguracao value="qualidade" label="Qualidade" icon={ClipboardCheck} />
          </TabsList>

          <TabsContent value="infraestrutura" className="mt-6">
            <Infraestrutura />
          </TabsContent>
          <TabsContent value="equipamentos" className="mt-6">
            <Equipamentos />
          </TabsContent>
          <TabsContent value="dispositivos" className="mt-6">
            <Dispositivos />
          </TabsContent>
          <TabsContent value="rede" className="mt-6">
            <Rede />
          </TabsContent>
          <TabsContent value="qualidade" className="mt-6">
            <Qualidade />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default Configuracoes;