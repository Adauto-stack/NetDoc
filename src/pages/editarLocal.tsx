import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Layout from "../components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { buscarLocal, salvarLocal, type LocalRegistro } from "../components/infraestruturaservice";
import { useEquipamentos } from "../components/equipamentoscontexto";

function EditarLocal() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { recarregar } = useEquipamentos();
  const [local, setLocal] = useState<LocalRegistro | null>(null);
  const [nome, setNome] = useState("");
  const [bloco, setBloco] = useState("");
  const [descricao, setDescricao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!id) return;
    buscarLocal(id)
      .then((registro) => {
        setLocal(registro);
        setNome(registro.nome);
        setBloco(registro.bloco);
        setDescricao(registro.descricao ?? "");
      })
      .catch((error: unknown) => setErro(error instanceof Error ? error.message : "Não foi possível carregar o local."))
      .finally(() => setCarregando(false));
  }, [id]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!id) return;
    setSalvando(true);
    try {
      await salvarLocal({ nome, bloco, descricao }, id);
      await recarregar();
      navigate("/configuracoes", { state: { aba: "infraestrutura" } });
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível atualizar o local.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div>
      <Layout Titulo="Editar Local" descricao="Altere os dados cadastrados do local" />
      <div className="max-w-xl p-5">
        {carregando ? <p role="status">Carregando local...</p> : !local ? (
          <div className="space-y-3 text-sm">
            <p role="alert">{erro ?? "Local não encontrado."}</p>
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
                  <Label htmlFor="nome">Nome do local</Label>
                  <Input id="nome" value={nome} onChange={(event) => setNome(event.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bloco">Bloco</Label>
                  <Input id="bloco" value={bloco} onChange={(event) => setBloco(event.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="descricao">Descrição (opcional)</Label>
                  <Input id="descricao" value={descricao} onChange={(event) => setDescricao(event.target.value)} />
                </div>
                <div className="flex gap-3 pt-2">
                  <Button type="submit" disabled={salvando}>{salvando ? "Salvando..." : "Salvar alterações"}</Button>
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

export default EditarLocal;
