import Layout from "../components/layout";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
import Infraestrutura from "./infraestrutura";
import Equipamentos from "./equipamentos";
import Rede from "./rede";
import Qualidade from "./qualidade";

function Configuracoes() {
  return (
    <div>
      <Layout Titulo="Configurações" descricao="Painel do técnico de rede" />

      <div className="p-5">
        <Tabs defaultValue="infraestrutura">
          <TabsList>
            <TabsTrigger value="infraestrutura">Infraestrutura</TabsTrigger>
            <TabsTrigger value="equipamentos">Equipamentos</TabsTrigger>
            <TabsTrigger value="rede">Rede</TabsTrigger>
            <TabsTrigger value="qualidade">Qualidade</TabsTrigger>
          </TabsList>

          <TabsContent value="infraestrutura" className="mt-6">
            <Infraestrutura />
          </TabsContent>
          <TabsContent value="equipamentos" className="mt-6">
            <Equipamentos />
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