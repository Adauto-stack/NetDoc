import { ClipboardCheck, CircleCheck, CircleX } from "lucide-react";
import Layout from "../components/layout";
import CardInfo from "../components/cardinf";
import TesteTable from "../components/testetable";
import { useInventario } from "../components/useinventario";

function TestesDeCertificacao() {
  const { resumo } = useInventario();

  return (
    <div className="w-full space-y-4 p-2 sm:p-4">
      <Layout Titulo="Testes de Certificação" descricao="Norma TIA-568.2-D e ISO 11801" />

      <div className="grid grid-cols-1 gap-4 px-3 py-2 sm:grid-cols-2 sm:px-4 xl:grid-cols-3">
        <CardInfo
          responsivo
          icon={<ClipboardCheck size={24} />}
          tittle="Testes Realizados"
          number={resumo.laudos.realizados}
          info="laudos registrados"
        />
        <CardInfo
          responsivo
          icon={<CircleCheck size={24} />}
          tittle="Aprovado"
          number={resumo.laudos.aprovados}
          info="laudos aprovados"
        />
        <CardInfo
          responsivo
          icon={<CircleX size={24} />}
          tittle="Reprovado"
          number={resumo.laudos.reprovados}
          info="laudos reprovados"
        />
      </div>

      <div className="w-full min-w-0 px-3 pb-4 sm:px-4">
        <TesteTable />
      </div>
    </div>
  );
}

export default TestesDeCertificacao;