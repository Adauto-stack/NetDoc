import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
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
import { listarLocais, salvarRack, type LocalRegistro } from "@/components/infraestruturaservice";
import { useEquipamentos } from "@/components/equipamentoscontexto";
import { TAMANHOS_RACK_U } from "@/components/rackunits";

function AdicionarRacks() {
  const navigate = useNavigate();
  const { recarregar } = useEquipamentos();

  const [nome, setNome] = useState("");
  const [localId, setLocalId] = useState("");
  const [tamanhoU, setTamanhoU] = useState<string>("");
  const [temperatura, setTemperatura] = useState("");
  const [locais, setLocais] = useState<LocalRegistro[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    listarLocais()
      .then(setLocais)
      .catch((error: unknown) => setErro(error instanceof Error ? error.message : "Não foi possível carregar os locais."));
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!localId) {
      setErro("Selecione um local para o rack.");
      return;
    }
    if (!TAMANHOS_RACK_U.some((tamanho) => String(tamanho) === tamanhoU)) {
      setErro("Selecione um tamanho padronizado para o rack.");
      return;
    }

    setSalvando(true);
    try {
      await salvarRack({ nome, localId, tamanhoU: Number(tamanhoU), temperatura: temperatura || null });
      await recarregar();
      navigate("/configuracoes", { state: { aba: "infraestrutura" } });
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível cadastrar o rack.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div>
      <Layout Titulo="Adicionar Rack" descricao="Cadastre um novo rack físico" />

      <div className="p-5 max-w-xl">
        <Card className="p-6">
          <CardContent className="p-0">
            <form onSubmit={handleSubmit} className="space-y-4">
              {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
              <div className="space-y-1.5">
                <Label htmlFor="nome">Nome do rack</Label>
                <Input
                  id="nome"
                  placeholder="Ex: RACK-A"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="local">Local</Label>
                <Select value={localId} onValueChange={(valor) => setLocalId(valor ?? "")}>
                  <SelectTrigger id="local">
                    <SelectValue placeholder="Selecione um local" />
                  </SelectTrigger>
                  <SelectContent>
                    {locais.filter((local) => local.ativo !== false).map((local) => (
                      <SelectItem key={local.id} value={local.id}>
                        {local.nome} ({local.bloco})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="tamanho">Tamanho (U)</Label>
                  <Select value={tamanhoU} onValueChange={(valor) => setTamanhoU(valor ?? "")}>
                    <SelectTrigger id="tamanho" className="w-full">
                      <SelectValue placeholder="Selecione o tamanho" />
                    </SelectTrigger>
                    <SelectContent>
                      {TAMANHOS_RACK_U.map((tamanho) => (
                        <SelectItem key={tamanho} value={String(tamanho)}>{tamanho}U</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="temperatura">Temperatura (°C)</Label>
                  <Input
                    id="temperatura"
                    type="number"
                    placeholder="Ex: 23"
                    value={temperatura}
                    onChange={(e) => setTemperatura(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="submit" disabled={salvando || locais.every((local) => local.ativo === false)}>
                  {salvando ? "Salvando..." : "Salvar"}
                </Button>
                <Button type="button" variant="outline" onClick={() => navigate("/configuracoes")}>
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default AdicionarRacks;