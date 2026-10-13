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
import LocalCombobox from "../components/localcombobox";
import { encontrarLocal } from "../components/localutils";
import { racksAdmin } from "../components/racksadmindata";

const categorias = ["Cat5e", "Cat6", "Cat6A"];

function AdicionarPatch() {
  const navigate = useNavigate();

  const [nome, setNome] = useState("");
  const [rackId, setRackId] = useState("");
  const [local, setLocal] = useState("");
  const [portasTotal, setPortasTotal] = useState("");
  const [categoria, setCategoria] = useState("");

  const [erroLocal, setErroLocal] = useState("");
  const [erroRack, setErroRack] = useState("");
  const [erroCategoria, setErroCategoria] = useState("");

  function voltar() {
    navigate("/configuracoes", { state: { aba: "equipamentos" } });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const localEncontrado = encontrarLocal(local);

    setErroLocal(localEncontrado ? "" : "Local não cadastrado. Escolha um da lista ou cadastre o local antes.");
    setErroRack(rackId ? "" : "Selecione um rack.");
    setErroCategoria(categoria ? "" : "Selecione a categoria.");

    if (!localEncontrado || !rackId || !categoria) return;

    // Por enquanto só exibe no console - a integração com o backend vem depois
    console.log({ nome, rackId, localId: localEncontrado.id, portasTotal, categoria });

    voltar();
  }

  return (
    <div>
      <Layout Titulo="Adicionar Patch Panel" descricao="Cadastre um novo patch panel" />

      <div className="p-5 max-w-xl">
        <Card className="p-6">
          <CardContent className="p-0">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="nome">Nome do patch panel</Label>
                <Input
                  id="nome"
                  placeholder="Ex: PP-A1"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rack">Rack</Label>
                <Select
                  value={rackId}
                  onValueChange={(valor) => {
                    setRackId(valor ?? "");
                    setErroRack("");
                  }}
                >
                  <SelectTrigger id="rack">
                    <SelectValue placeholder="Selecione um rack" />
                  </SelectTrigger>
                  <SelectContent>
                    {racksAdmin.map((rack) => (
                      <SelectItem key={rack.id} value={rack.id}>
                        {rack.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {erroRack && <p className="text-sm text-red-600">{erroRack}</p>}
              </div>

              <LocalCombobox
                id="local"
                value={local}
                onChange={(valor) => {
                  setLocal(valor);
                  setErroLocal("");
                }}
                erro={erroLocal}
              />

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="portas">Total de portas</Label>
                  <Input
                    id="portas"
                    type="number"
                    min={1}
                    placeholder="Ex: 24"
                    value={portasTotal}
                    onChange={(e) => setPortasTotal(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="categoria">Categoria</Label>
                  <Select
                    value={categoria}
                    onValueChange={(valor) => {
                      setCategoria(valor ?? "");
                      setErroCategoria("");
                    }}
                  >
                    <SelectTrigger id="categoria">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {categorias.map((opcao) => (
                        <SelectItem key={opcao} value={opcao}>
                          {opcao}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {erroCategoria && <p className="text-sm text-red-600">{erroCategoria}</p>}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="submit">Salvar</Button>
                <Button type="button" variant="outline" onClick={voltar}>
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

export default AdicionarPatch;