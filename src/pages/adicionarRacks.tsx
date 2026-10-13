import { useState, type FormEvent } from "react";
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
import { locais } from "@/components/locaisdata";

function AdicionarRacks() {
  const navigate = useNavigate();

  const [nome, setNome] = useState("");
  const [localId, setLocalId] = useState("");
  const [tamanhoU, setTamanhoU] = useState("");
  const [temperatura, setTemperatura] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!localId) {
      alert("Selecione um local para o rack.");
      return;
    }

    // Por enquanto só exibe no console - a integração com o backend vem depois
    console.log({ nome, localId, tamanhoU, temperatura });

    navigate("/configuracoes");
  }

  return (
    <div>
      <Layout Titulo="Adicionar Rack" descricao="Cadastre um novo rack físico" />

      <div className="p-5 max-w-xl">
        <Card className="p-6">
          <CardContent className="p-0">
            <form onSubmit={handleSubmit} className="space-y-4">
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
                    {locais.map((local) => (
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
                  <Input
                    id="tamanho"
                    type="number"
                    placeholder="Ex: 24"
                    value={tamanhoU}
                    onChange={(e) => setTamanhoU(e.target.value)}
                    required
                  />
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
                <Button type="submit">Salvar</Button>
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