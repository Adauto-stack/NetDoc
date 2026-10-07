import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

function AdicionarLocal() {
  const navigate = useNavigate();

  const [nome, setNome] = useState("");
  const [bloco, setBloco] = useState("");
  const [descricao, setDescricao] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();

    // Por enquanto só exibe no console - a integração com o backend vem depois
    console.log({ nome, bloco, descricao });

    navigate("/configuracoes");
  }

  return (
    <div>
      <Layout Titulo="Adicionar Local" descricao="Cadastre um novo local da escola" />

      <div className="p-5 max-w-xl">
        <Card className="p-6">
          <CardContent className="p-0">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="nome">Nome do local</Label>
                <Input
                  id="nome"
                  placeholder="Ex: Laboratório de Informática"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bloco">Bloco</Label>
                <Input
                  id="bloco"
                  placeholder="Ex: Bloco A"
                  value={bloco}
                  onChange={(e) => setBloco(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="descricao">Descrição (opcional)</Label>
                <Input
                  id="descricao"
                  placeholder="Ex: Sala com 20 computadores"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                />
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

export default AdicionarLocal;