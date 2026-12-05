import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { salvarLocal } from "../components/infraestruturaservice";
import { useEquipamentos } from "../components/equipamentoscontexto";

function AdicionarLocal() {
  const navigate = useNavigate();
  const { recarregar } = useEquipamentos();

  const [nome, setNome] = useState("");
  const [andar, setAndar] = useState<"Andar 1" | "Andar 2" | "">("");
  const [descricao, setDescricao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (andar !== "Andar 1" && andar !== "Andar 2") {
      setErro("Selecione Andar 1 ou Andar 2.");
      return;
    }
    setSalvando(true);
    try {
      await salvarLocal({ nome, andar, descricao });
      await recarregar();
      navigate("/configuracoes", { state: { aba: "infraestrutura" } });
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível cadastrar o local.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div>
      <Layout Titulo="Adicionar Local" descricao="Cadastre um novo local da escola" />

      <div className="p-5 max-w-xl">
        <Card className="p-6">
          <CardContent className="p-0">
            <form onSubmit={handleSubmit} className="space-y-4">
              {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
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
                <Label htmlFor="andar">Andar</Label>
                <Select value={andar} onValueChange={(valor) => setAndar(valor ?? "")}>
                  <SelectTrigger id="andar" className="w-full"><SelectValue placeholder="Selecione o andar" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Andar 1">Andar 1</SelectItem>
                    <SelectItem value="Andar 2">Andar 2</SelectItem>
                  </SelectContent>
                </Select>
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
                <Button type="submit" disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</Button>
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