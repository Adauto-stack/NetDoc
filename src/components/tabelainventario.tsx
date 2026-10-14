import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

// Dados fictícios - trocar pela chamada de API quando o backend estiver pronto
const pontos = [
  { id: "PT-001", local: "Sala 01 - Bloco A", pp: "PP-A1", portaPP: 1, sw: "SW-A1", portaSW: 1, categoria: "Cat6", status: "Ativo" },
  { id: "PT-002", local: "Sala 02 - Bloco A", pp: "PP-A1", portaPP: 2, sw: "SW-A1", portaSW: 2, categoria: "Cat6", status: "Ativo" },
  { id: "PT-003", local: "Sala 03 - Bloco A", pp: "PP-A1", portaPP: 3, sw: "SW-A1", portaSW: 3, categoria: "Cat5e", status: "Inativo" },
  { id: "PT-004", local: "Laboratório de Informática", pp: "PP-A2", portaPP: 4, sw: "SW-A2", portaSW: 12, categoria: "Cat6A", status: "Ativo" },
  { id: "PT-005", local: "Laboratório de Informática", pp: "PP-A2", portaPP: 5, sw: "SW-A2", portaSW: 13, categoria: "Cat6A", status: "Ativo" },
  { id: "PT-006", local: "Biblioteca", pp: "PP-B1", portaPP: 7, sw: "SW-B1", portaSW: 7, categoria: "Cat6", status: "Ativo" },
  { id: "PT-007", local: "Secretaria", pp: "PP-B1", portaPP: 8, sw: "SW-B1", portaSW: 8, categoria: "Cat6", status: "Defeito" },
  { id: "PT-008", local: "Coordenação Pedagógica", pp: "PP-B1", portaPP: 9, sw: "SW-B1", portaSW: 9, categoria: "Cat6", status: "Ativo" },
  { id: "PT-009", local: "Diretoria", pp: "PP-B2", portaPP: 2, sw: "SW-B2", portaSW: 4, categoria: "Cat6A", status: "Ativo" },
  { id: "PT-010", local: "Sala dos Professores", pp: "PP-B2", portaPP: 3, sw: "SW-B2", portaSW: 5, categoria: "Cat6", status: "Reservado" },
  { id: "PT-011", local: "Quadra Coberta - AP", pp: "PP-C1", portaPP: 1, sw: "SW-C1", portaSW: 22, categoria: "Cat6", status: "Ativo" },
  { id: "PT-012", local: "Refeitório - AP", pp: "PP-C1", portaPP: 2, sw: "SW-C1", portaSW: 23, categoria: "Cat6", status: "Ativo" },
  { id: "PT-013", local: "Portaria - CFTV", pp: "PP-C1", portaPP: 5, sw: "SW-C1", portaSW: 24, categoria: "Cat5e", status: "Inativo" },
  { id: "PT-014", local: "Sala 04 - Bloco C", pp: "PP-C2", portaPP: 6, sw: "SW-C1", portaSW: 15, categoria: "Cat6", status: "Ativo" },
  { id: "PT-015", local: "Almoxarifado", pp: "PP-C2", portaPP: 7, sw: "SW-C1", portaSW: 16, categoria: "Cat5e", status: "Reservado" },
];

function corDoStatus(status: string) {
  switch (status) {
    case "Ativo":
      return "bg-emerald-500";
    case "Inativo":
      return "bg-slate-400";
    case "Defeito":
      return "bg-red-500";
    case "Reservado":
      return "bg-blue-500";
    default:
      return "bg-slate-400";
  }
}

function corDoTexto(status: string) {
  switch (status) {
    case "Ativo":
      return "text-emerald-600";
    case "Inativo":
      return "text-slate-500";
    case "Defeito":
      return "text-red-600";
    case "Reservado":
      return "text-blue-600";
    default:
      return "text-slate-500";
  }
}

function TabelaInventario() {
  return (
    <Card className="w-full p-4 sm:p-6">
      <CardHeader className="mb-4 p-0">
        <CardTitle>Inventário de pontos de rede</CardTitle>
        <CardDescription>Mapeamento ponto → patch panel → switch</CardDescription>
      </CardHeader>

      <CardContent className="p-0">
        <div className="w-full overflow-x-auto">
          <table className="min-w-[760px] w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                <th className="py-3 pr-4 font-medium">ID</th>
                <th className="py-3 pr-4 font-medium">Localização</th>
                <th className="py-3 pr-4 font-medium">Patch Panel</th>
                <th className="py-3 pr-4 font-medium">Porta PP</th>
                <th className="py-3 pr-4 font-medium">Switch</th>
                <th className="py-3 pr-4 font-medium">Porta SW</th>
                <th className="py-3 pr-4 font-medium">Categoria</th>
                <th className="py-3 pr-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {pontos.map((ponto) => (
                <tr key={ponto.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="py-3 pr-4">
                    <span className="font-medium text-blue-600">{ponto.id}</span>
                  </td>
                  <td className="py-3 pr-4">{ponto.local}</td>
                  <td className="py-3 pr-4">{ponto.pp}</td>
                  <td className="py-3 pr-4">{ponto.portaPP}</td>
                  <td className="py-3 pr-4">{ponto.sw}</td>
                  <td className="py-3 pr-4">{ponto.portaSW}</td>
                  <td className="py-3 pr-4">
                    <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
                      {ponto.categoria}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${corDoTexto(ponto.status)}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${corDoStatus(ponto.status)}`} />
                      {ponto.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

export default TabelaInventario;