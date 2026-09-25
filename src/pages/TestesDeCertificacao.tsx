import Layout from "../components/layout";
import CardInfo from "../components/cardinf";
import { ClipboardCheck } from "lucide-react";
import { CircleCheck } from "lucide-react";
import { CircleX } from "lucide-react";
import TesteTable from "../components/testetable";
import { testesStats } from "../components/testedata";

function TestesDeCertificacao() {
  return (
    <div>
      <Layout Titulo="Testes de Certificação" descricao="Norma TIA-568.2-D e ISO 11801" />

      <div className="flex flex-row items-center">
        <CardInfo
          icon={<ClipboardCheck className="text-muted-foreground ml-3" strokeWidth={3} size={24} />}
          tittle="Testes Realizados"
          number={testesStats.realizados}
          info={testesStats.certificadora}
        />
        <CardInfo
          icon={<CircleCheck className="text-muted-foreground ml-3" strokeWidth={3} size={24} />}
          tittle="Pass"
          number={testesStats.pass}
          info=""
        />
        <CardInfo
          icon={<CircleX className="text-muted-foreground ml-3" strokeWidth={3} size={24} />}
          tittle="Fail"
          number={testesStats.fail}
          info=""
        />
      </div>

      <TesteTable />
    </div>
  );
}

export default TestesDeCertificacao;