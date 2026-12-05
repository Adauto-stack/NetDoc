import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Layout from "../components/layout";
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
import {
  buscarRack,
  listarLocais,
  salvarRack,
  type LocalRegistro,
  type RackRegistro,
} from "../components/infraestruturaservice";
import { useEquipamentos } from "../components/equipamentoscontexto";
import { TAMANHOS_RACK_U } from "../components/rackunits";

function EditarRack() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { recarregar } = useEquipamentos();
  const [rack, setRack] = useState<RackRegistro | null>(null);
  const [locais, setLocais] = useState<LocalRegistro[]>([]);
  const [nome, setNome] = useState("");
  const [localId, setLocalId] = useState("");
  const [tamanhoU, setTamanhoU] = useState("");
  const [temperatura, setTemperatura] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([buscarRack(id), listarLocais()])
      .then(([registro, locaisAtuais]) => {
        setRack(registro);
        setLocais(locaisAtuais);
        setNome(registro.nome);
        setLocalId(registro.localId ?? "");
        setTamanhoU(String(registro.tamanhoU));
        setTemperatura(registro.temperatura == null ? "" : String(registro.temperatura));
      })
      .catch((error: unknown) => setErro(error instanceof Error ? error.message : "Não foi possível carregar o rack."))
      .finally(() => setCarregando(false));
  }, [id]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!id) return;
    if (!TAMANHOS_RACK_U.some((tamanho) => String(tamanho) === tamanhoU)) {
      setErro("Selecione um tamanho padronizado para o rack.");
      return;
    }
    setSalvando(true);
    try {
      await salvarRack({ nome, localId, tamanhoU: Number(tamanhoU), temperatura: temperatura || null }, id);
      await recarregar();
      navigate("/configuracoes", { state: { aba: "infraestrutura" } });
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível atualizar o rack.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div>
      <Layout Titulo="Editar Rack" descricao="Altere a identificação e instalação do rack" />
      <div className="max-w-xl p-5">
        {carregando ? <p role="status">Carregando rack...</p> : !rack ? (
          <div className="space-y-3 text-sm">
            <p role="alert">{erro ?? "Rack não encontrado."}</p>
            <Link to="/configuracoes" state={{ aba: "infraestrutura" }} className="text-blue-600 underline">
              Voltar para Configurações
            </Link>
          </div>
        ) : (
          <Card className="p-6">
            <CardContent className="p-0">
              <form onSubmit={handleSubmit} className="space-y-4">
                {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
                <div className="space-y-1.5">
                  <Label htmlFor="nome">Nome do rack</Label>
                  <Input id="nome" value={nome} onChange={(event) => setNome(event.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="local">Local</Label>
                  <Select value={localId} onValueChange={(valor) => setLocalId(valor ?? "")}>
                    <SelectTrigger id="local"><SelectValue placeholder="Selecione um local" /></SelectTrigger>
                    <SelectContent>
                      {locais.filter((local) => local.ativo !== false).map((local) => (
                        <SelectItem key={local.id} value={local.id}>{local.nome} ({local.bloco})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="tamanho">Tamanho (U)</Label>
                    <Select value={tamanhoU} onValueChange={(valor) => setTamanhoU(valor ?? "")}>
                      <SelectTrigger id="tamanho" className="w-full"><SelectValue placeholder="Selecione o tamanho" /></SelectTrigger>
                      <SelectContent>
                        {TAMANHOS_RACK_U.map((tamanho) => (
                          <SelectItem key={tamanho} value={String(tamanho)}>{tamanho}U</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="temperatura">Temperatura (°C)</Label>
                    <Input id="temperatura" type="number" step="0.1" value={temperatura} onChange={(event) => setTemperatura(event.target.value)} />
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <Button type="submit" disabled={salvando || locais.length === 0}>
                    {salvando ? "Salvando..." : "Salvar alterações"}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => navigate("/configuracoes", { state: { aba: "infraestrutura" } })}>
                    Cancelar
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export default EditarRack;
