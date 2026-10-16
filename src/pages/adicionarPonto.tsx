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
import { useEquipamentos } from "../components/equipamentoscontexto";
import { pontosAdmin, proximoIdDePonto } from "../components/pontosadmindata";
import type { Status } from "../components/statusbadge";

const categorias = ["Cat5e", "Cat6", "Cat6A"];
const statusOpcoes: Status[] = ["Ativo", "Inativo", "Defeito", "Reservado"];

type Erros = Record<string, string>;

function MensagemErro({ texto }: { texto?: string }) {
  if (!texto) return null;
  return <p className="text-sm text-red-600">{texto}</p>;
}

function AdicionarPonto() {
  const navigate = useNavigate();
  // Listas ao vivo do cadastro (inclui o que o técnico cadastrou em Equipamentos)
  const { switches: switchesAdmin, patchPanels: patchPanelsAdmin } = useEquipamentos();

  const [id, setId] = useState(proximoIdDePonto());
  const [local, setLocal] = useState("");
  const [patchPanelId, setPatchPanelId] = useState("");
  const [portaPP, setPortaPP] = useState("");
  const [switchId, setSwitchId] = useState("");
  const [portaSW, setPortaSW] = useState("");
  const [categoria, setCategoria] = useState("");
  const [status, setStatus] = useState<Status>("Ativo");

  const [erros, setErros] = useState<Erros>({});

  function limparErro(campo: string) {
    setErros((atual) => ({ ...atual, [campo]: "" }));
  }

  function voltar() {
    navigate("/configuracoes", { state: { aba: "rede" } });
  }

  function validar(): Erros {
    const novosErros: Erros = {};

    if (!encontrarLocal(local)) {
      novosErros.local = "Local não cadastrado. Escolha um da lista ou cadastre o local antes.";
    }

    if (pontosAdmin.some((p) => p.id.toLowerCase() === id.trim().toLowerCase())) {
      novosErros.id = "Já existe um ponto com esse nome.";
    }

    if (!categoria) novosErros.categoria = "Selecione a categoria.";

    // Patch panel + porta: a porta precisa existir e estar livre
    const patchPanel = patchPanelsAdmin.find((pp) => pp.id === patchPanelId);
    const numeroPortaPP = Number(portaPP);

    if (!patchPanel) {
      novosErros.patchPanel = "Selecione um patch panel.";
    } else if (numeroPortaPP < 1 || numeroPortaPP > patchPanel.portasTotal) {
      novosErros.portaPP = `${patchPanel.nome} tem apenas ${patchPanel.portasTotal} portas.`;
    } else {
      const ocupante = pontosAdmin.find(
        (p) => p.patchPanelId === patchPanel.id && p.portaPP === numeroPortaPP
      );
      if (ocupante) {
        novosErros.portaPP = `Porta ${numeroPortaPP} do ${patchPanel.nome} já está em uso (${ocupante.id}).`;
      }
    }

    // Switch + porta: mesma regra
    const sw = switchesAdmin.find((s) => s.id === switchId);
    const numeroPortaSW = Number(portaSW);

    if (!sw) {
      novosErros.sw = "Selecione um switch.";
    } else if (numeroPortaSW < 1 || numeroPortaSW > sw.portasTotal) {
      novosErros.portaSW = `${sw.nome} tem apenas ${sw.portasTotal} portas.`;
    } else {
      const ocupante = pontosAdmin.find(
        (p) => p.switchId === sw.id && p.portaSW === numeroPortaSW
      );
      if (ocupante) {
        novosErros.portaSW = `Porta ${numeroPortaSW} do ${sw.nome} já está em uso (${ocupante.id}).`;
      }
    }

    return novosErros;
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const novosErros = validar();
    setErros(novosErros);

    if (Object.keys(novosErros).length > 0) return;

    const localEncontrado = encontrarLocal(local)!;

    // Por enquanto só exibe no console - a integração com o backend vem depois
    console.log({
      id,
      localId: localEncontrado.id,
      patchPanelId,
      portaPP: Number(portaPP),
      switchId,
      portaSW: Number(portaSW),
      categoria,
      status,
    });

    voltar();
  }

  return (
    <div>
      <Layout Titulo="Adicionar Ponto de Rede" descricao="Cadastre um novo ponto de rede" />

      <div className="p-5 max-w-xl">
        <Card className="p-6">
          <CardContent className="p-0">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="id">Identificação do ponto</Label>
                <Input
                  id="id"
                  placeholder="Ex: PT-009"
                  value={id}
                  onChange={(e) => {
                    setId(e.target.value);
                    limparErro("id");
                  }}
                  required
                />
                <MensagemErro texto={erros.id} />
              </div>

              <LocalCombobox
                id="local"
                value={local}
                onChange={(valor) => {
                  setLocal(valor);
                  limparErro("local");
                }}
                erro={erros.local}
              />

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="patchpanel">Patch panel</Label>
                  <Select
                    value={patchPanelId}
                    onValueChange={(valor) => {
                      setPatchPanelId(valor ?? "");
                      limparErro("patchPanel");
                      limparErro("portaPP");

                      // Sugere a categoria do patch panel escolhido (continua editável)
                      const escolhido = patchPanelsAdmin.find((pp) => pp.id === valor);
                      if (escolhido && !categoria) setCategoria(escolhido.categoria);
                    }}
                  >
                    <SelectTrigger id="patchpanel">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {patchPanelsAdmin.map((pp) => (
                        <SelectItem key={pp.id} value={pp.id}>
                          {pp.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <MensagemErro texto={erros.patchPanel} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="portapp">Porta no patch panel</Label>
                  <Input
                    id="portapp"
                    type="number"
                    min={1}
                    placeholder="Ex: 1"
                    value={portaPP}
                    onChange={(e) => {
                      setPortaPP(e.target.value);
                      limparErro("portaPP");
                    }}
                    required
                  />
                  <MensagemErro texto={erros.portaPP} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="switch">Switch</Label>
                  <Select
                    value={switchId}
                    onValueChange={(valor) => {
                      setSwitchId(valor ?? "");
                      limparErro("sw");
                      limparErro("portaSW");
                    }}
                  >
                    <SelectTrigger id="switch">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {switchesAdmin.map((sw) => (
                        <SelectItem key={sw.id} value={sw.id}>
                          {sw.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <MensagemErro texto={erros.sw} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="portasw">Porta no switch</Label>
                  <Input
                    id="portasw"
                    type="number"
                    min={1}
                    placeholder="Ex: 1"
                    value={portaSW}
                    onChange={(e) => {
                      setPortaSW(e.target.value);
                      limparErro("portaSW");
                    }}
                    required
                  />
                  <MensagemErro texto={erros.portaSW} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="categoria">Categoria do cabo</Label>
                  <Select
                    value={categoria}
                    onValueChange={(valor) => {
                      setCategoria(valor ?? "");
                      limparErro("categoria");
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
                  <MensagemErro texto={erros.categoria} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="status">Status</Label>
                  <Select value={status} onValueChange={(valor) => setStatus(valor as Status)}>
                    <SelectTrigger id="status">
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

export default AdicionarPonto;