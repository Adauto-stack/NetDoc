import { useMemo, useState, type FormEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import type { SwitchStatus } from "./switchdata";
import type { DadosSwitch, SwitchAdmin } from "./switchesadmindata";
import { validarFaixaDePortas, type Erros, type Resultado } from "./equipamentosregra";
import { erroDeReducao, pontosPorPortaDoSwitch } from "./equipamentoshelpers";
import CampoPortas from "./campoportas";
import PainelPortas from "./painelportas";
import DetalhePorta from "./detalheporta";
import MensagemErro from "./mensagemerro";
import { useEquipamentos } from "./equipamentoscontexto";
import RackUFields from "./rackufields";

const statusOpcoes: SwitchStatus[] = ["Online", "Manutenção", "Offline"];

interface FormSwitchProps {
  inicial?: SwitchAdmin; // presente = modo edição
  aoSalvar: (dados: DadosSwitch) => Promise<Resultado>;
  aoCancelar: () => void;
}

// Formulário + painel visual do switch. O painel mostra, ao vivo, a quantidade de portas digitada.
function FormSwitch({ inicial, aoSalvar, aoCancelar }: FormSwitchProps) {
  const { pontos, racks, locais } = useEquipamentos();
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [modelo, setModelo] = useState(inicial?.modelo ?? "");
  const [rackId, setRackId] = useState(inicial?.rackId ?? "");
  const [rackPosicaoU, setRackPosicaoU] = useState<number | null>(inicial?.rackPosicaoU ?? null);
  const [alturaU, setAlturaU] = useState(inicial?.alturaU ?? 1);
  const [ip, setIp] = useState(inicial?.ip ?? "");
  const [uplink, setUplink] = useState(inicial?.uplink ?? "");
  const [portasTotal, setPortasTotal] = useState(inicial ? String(inicial.portasTotal) : "");
  const [status, setStatus] = useState<SwitchStatus>(inicial?.status ?? "Online");

  const [erros, setErros] = useState<Erros>({});
  const [portaSelecionada, setPortaSelecionada] = useState<number | null>(null);
  const [salvando, setSalvando] = useState(false);

  const ocupacao = useMemo(
    () => (inicial ? pontosPorPortaDoSwitch(pontos, inicial.id) : new Map()),
    [inicial, pontos]
  );

  const total = portasTotal === "" ? NaN : Number(portasTotal);

  // Validação ao vivo do total de portas (faixa mínima/máxima e portas já em uso)
  const erroAoVivo =
    portasTotal === "" ? undefined : validarFaixaDePortas(total) ?? erroDeReducao(total, ocupacao) ?? undefined;
  const erroPortas = erroAoVivo ?? erros.portasTotal;

  function limpar(campo: string) {
    setErros((atual) => ({ ...atual, [campo]: "" }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSalvando(true);
    try {
      const resultado = await aoSalvar({ nome, modelo, rackId, rackPosicaoU, alturaU, ip, uplink, portasTotal: total, status });
      if (!resultado.ok) setErros(resultado.erros);
    } finally {
      setSalvando(false);
    }
  }

  const portaValida = portaSelecionada !== null && portaSelecionada <= total;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <Card className="p-6">
        <CardContent className="p-0">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <MensagemErro texto={erros.geral} />

            <div className="space-y-1.5">
              <Label htmlFor="nome">Nome do switch</Label>
              <Input
                id="nome"
                placeholder="Ex: SW-A1"
                value={nome}
                onChange={(e) => {
                  setNome(e.target.value);
                  limpar("nome");
                }}
              />
              <MensagemErro texto={erros.nome} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="modelo">Modelo</Label>
              <Input
                id="modelo"
                placeholder="Ex: Cisco CBS350-24T"
                value={modelo}
                onChange={(e) => {
                  setModelo(e.target.value);
                  limpar("modelo");
                }}
              />
              <MensagemErro texto={erros.modelo} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rack">Rack onde está instalado</Label>
              <Select
                value={rackId}
                onValueChange={(valor) => {
                  setRackId(valor ?? "");
                  limpar("rackId");
                }}
              >
                <SelectTrigger className="w-full" id="rack">
                  <SelectValue placeholder="Selecione um rack" />
                </SelectTrigger>
                <SelectContent>
                  {racks.filter((rack) => rack.ativo !== false || rack.id === rackId).map((rack) => (
                    <SelectItem key={rack.id} value={rack.id}>
                      {rack.nome} · {locais.find((local) => local.id === rack.localId)?.nome ?? "Local não informado"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {rackId && (
                <p className="text-xs text-muted-foreground">
                  Local: {locais.find((local) => local.id === racks.find((rack) => rack.id === rackId)?.localId)?.nome ?? "Não informado"} (definido pelo rack)
                </p>
              )}
              <MensagemErro texto={erros.rackId} />
            </div>

            <RackUFields
              tamanhoU={racks.find((rack) => rack.id === rackId)?.tamanhoU}
              rackPosicaoU={rackPosicaoU}
              alturaU={alturaU}
              erros={erros}
              aoMudarPosicao={setRackPosicaoU}
              aoMudarAltura={setAlturaU}
            />

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ip">Endereço IP</Label>
                <Input
                  id="ip"
                  placeholder="Ex: 10.10.1.11"
                  value={ip}
                  onChange={(e) => {
                    setIp(e.target.value);
                    limpar("ip");
                  }}
                />
                <MensagemErro texto={erros.ip} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="uplink">Uplink</Label>
                <Input
                  id="uplink"
                  placeholder="Ex: Fibra LC 1G"
                  value={uplink}
                  onChange={(e) => {
                    setUplink(e.target.value);
                    limpar("uplink");
                  }}
                />
                <MensagemErro texto={erros.uplink} />
              </div>
            </div>

            <CampoPortas
              id="portas"
              valor={portasTotal}
              aoMudar={(valor) => {
                setPortasTotal(valor);
                limpar("portasTotal");
              }}
              erro={erroPortas}
              sugestoes={[8, 16, 24, 48]}
            />

            <div className="space-y-1.5">
              <Label htmlFor="status">Status</Label>
              <Select value={status} onValueChange={(valor) => setStatus(valor as SwitchStatus)}>
                <SelectTrigger className="w-full" id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusOpcoes.map((opcao) => (
                    <SelectItem key={opcao} value={opcao}>
                      {opcao}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={salvando} className="bg-blue-600 text-white hover:bg-blue-700">
                {salvando ? "Salvando..." : inicial ? "Salvar alterações" : "Cadastrar switch"}
              </Button>
              <Button type="button" variant="outline" onClick={aoCancelar}>
                Cancelar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="min-w-0 p-6">
        <CardContent className="space-y-4 p-0">
          <h2 className="font-semibold">Painel frontal</h2>
          <PainelPortas
            tipo="switch"
            titulo={`${nome.trim() || "Novo switch"}${modelo.trim() ? ` · ${modelo.trim()}` : ""}`}
            total={total}
            ocupacao={ocupacao}
            selecionada={portaValida ? portaSelecionada : null}
            aoSelecionar={setPortaSelecionada}
          />
          {portaValida && portaSelecionada !== null && (
            <DetalhePorta
              equipamento={nome.trim() || "Novo switch"}
              porta={portaSelecionada}
              ponto={ocupacao.get(portaSelecionada)}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default FormSwitch;