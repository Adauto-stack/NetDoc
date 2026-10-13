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
import LocalCombobox from "@/components/localcombobox";
import { encontrarLocal } from "../components/localutils";
import { racksAdmin } from "../components/racksadmindata";
import type { SwitchStatus } from "../components/switchdata";

const statusOpcoes: SwitchStatus[] = ["Online", "Manutenção", "Offline"];

function AdicionarSwitch() {
  const navigate = useNavigate();

  const [nome, setNome] = useState("");
  const [modelo, setModelo] = useState("");
  const [rackId, setRackId] = useState("");
  const [local, setLocal] = useState("");
  const [ip, setIp] = useState("");
  const [uplink, setUplink] = useState("");
  const [portasTotal, setPortasTotal] = useState("");
  const [status, setStatus] = useState<SwitchStatus>("Online");

  const [erroLocal, setErroLocal] = useState("");
  const [erroRack, setErroRack] = useState("");

  function voltar() {
    navigate("/configuracoes", { state: { aba: "equipamentos" } });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const localEncontrado = encontrarLocal(local);
    const semRack = !rackId;

    setErroLocal(localEncontrado ? "" : "Local não cadastrado. Escolha um da lista ou cadastre o local antes.");
    setErroRack(semRack ? "Selecione um rack." : "");

    if (!localEncontrado || semRack) return;

    // Por enquanto só exibe no console - a integração com o backend vem depois
    console.log({ nome, modelo, rackId, localId: localEncontrado.id, ip, uplink, portasTotal, status });

    voltar();
  }

  return (
    <div>
      <Layout Titulo="Adicionar Switch" descricao="Cadastre um novo switch na rede" />

      <div className="p-5 max-w-xl">
        <Card className="p-6">
          <CardContent className="p-0">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="nome">Nome do switch</Label>
                  <Input
                    id="nome"
                    placeholder="Ex: SW-A1"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="modelo">Modelo</Label>
                  <Input
                    id="modelo"
                    placeholder="Ex: Cisco CBS350-24T"
                    value={modelo}
                    onChange={(e) => setModelo(e.target.value)}
                    required
                  />
                </div>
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
                  <Label htmlFor="ip">Endereço IP</Label>
                  <Input
                    id="ip"
                    placeholder="Ex: 10.10.1.11"
                    value={ip}
                    onChange={(e) => setIp(e.target.value)}
                    pattern="^(\d{1,3}\.){3}\d{1,3}$"
                    title="Use o formato 10.10.1.11"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="uplink">Uplink</Label>
                  <Input
                    id="uplink"
                    placeholder="Ex: Fibra LC 1G"
                    value={uplink}
                    onChange={(e) => setUplink(e.target.value)}
                    required
                  />
                </div>
              </div>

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
                  <Label htmlFor="status">Status</Label>
                  <Select value={status} onValueChange={(valor) => setStatus(valor as SwitchStatus)}>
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

export default AdicionarSwitch;