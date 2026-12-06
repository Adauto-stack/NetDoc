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
import { useEquipamentos } from "../components/equipamentoscontexto";
import { ROTULOS_CARGO, type Cargo } from "../components/authcontext";
import { nomeDoLocal } from "../components/localutils";
import {
  normasDisponiveis,
  proximoIdDeTeste,
} from "../components/testesadmindata";
import type { Resultado } from "../components/resultadobadge";

type Erros = Record<string, string>;

interface ResponsavelTecnico {
  id: string;
  nome: string;
  cargo: Extract<Cargo, "gerente" | "administrador">;
}

interface UsuarioListagem {
  id: string;
  nome: string;
  cargo: Cargo;
}

function ehUsuarioListagem(value: unknown): value is UsuarioListagem {
  if (!value || typeof value !== "object") return false;
  const usuario = value as Record<string, unknown>;
  return typeof usuario.id === "string"
    && typeof usuario.nome === "string"
    && (usuario.cargo === "gerente" || usuario.cargo === "administrador" || usuario.cargo === "visualizador");
}

async function buscarResponsaveisTecnicos(): Promise<ResponsavelTecnico[]> {
  const response = await fetch("/api/usuarios", { credentials: "same-origin" });
  const body = await response.json() as { data?: unknown; mensagem?: string };
  if (!response.ok) throw new Error(body.mensagem ?? "Não foi possível carregar os responsáveis.");
  if (!Array.isArray(body.data) || !body.data.every(ehUsuarioListagem)) {
    throw new Error("A lista de responsáveis recebida do servidor está em formato inválido.");
  }
  return body.data.filter((usuario): usuario is ResponsavelTecnico =>
    usuario.cargo === "gerente" || usuario.cargo === "administrador",
  );
}

function MensagemErro({ texto }: { texto?: string }) {
  if (!texto) return null;
  return <p className="text-sm text-red-600">{texto}</p>;
}

// Data de hoje no formato do <input type="date"> (AAAA-MM-DD), no fuso local
function hojeIso() {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

function AdicionarTeste() {
  const navigate = useNavigate();
  const { pontos, locais, testes, salvarTeste } = useEquipamentos();

  const [responsaveis, setResponsaveis] = useState<ResponsavelTecnico[]>([]);
  const [carregandoResponsaveis, setCarregandoResponsaveis] = useState(true);
  const [erroResponsaveis, setErroResponsaveis] = useState<string | null>(null);
  const [id, setId] = useState(() => proximoIdDeTeste(testes));
  const [pontoId, setPontoId] = useState("");
  const [norma, setNorma] = useState("");
  const [next, setNext] = useState("");
  const [atenuacao, setAtenuacao] = useState("");
  const [data, setData] = useState(hojeIso());
  const [tecnicoId, setTecnicoId] = useState("");
  const [resultado, setResultado] = useState<Resultado>("PASS");

  const [erros, setErros] = useState<Erros>({});
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    let ativo = true;
    buscarResponsaveisTecnicos()
      .then((lista) => {
        if (ativo) {
          setResponsaveis(lista);
          setErroResponsaveis(null);
        }
      })
      .catch((error: unknown) => {
        if (ativo) setErroResponsaveis(error instanceof Error ? error.message : "Não foi possível carregar os responsáveis.");
      })
      .finally(() => {
        if (ativo) setCarregandoResponsaveis(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  function limparErro(campo: string) {
    setErros((atual) => ({ ...atual, [campo]: "" }));
  }

  function voltar() {
    navigate("/configuracoes", { state: { aba: "qualidade" } });
  }

  function validar(): Erros {
    const novosErros: Erros = {};

    if (testes.some((t) => t.id.toLowerCase() === id.trim().toLowerCase())) {
      novosErros.id = "Já existe um laudo com esse código.";
    }

    if (!pontoId) novosErros.ponto = "Selecione o ponto de rede testado.";
    if (!norma) novosErros.norma = "Selecione a norma.";
    if (!tecnicoId) novosErros.tecnico = "Selecione o responsável pelo teste.";

    if (!(Number(next) > 0)) novosErros.next = "Informe um valor maior que zero.";
    if (!(Number(atenuacao) > 0)) novosErros.atenuacao = "Informe um valor maior que zero.";

    if (data > hojeIso()) novosErros.data = "A data do teste não pode ser no futuro.";

    return novosErros;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const novosErros = validar();
    setErros(novosErros);

    if (Object.keys(novosErros).length > 0) return;

    setSalvando(true);
    const resultadoSalvar = await salvarTeste({
      id: id.trim(),
      pontoId,
      norma,
      next: Number(next),
      atenuacao: Number(atenuacao),
      data,
      tecnico: responsaveis.find((responsavel) => responsavel.id === tecnicoId)?.nome ?? "",
      resultado,
    });
    setSalvando(false);
    if (!resultadoSalvar.ok) {
      setErros({ geral: resultadoSalvar.erros.geral ?? "Não foi possível salvar o teste." });
      return;
    }
    voltar();
  }

  return (
    <div>
      <Layout Titulo="Adicionar Teste" descricao="Registre um novo laudo de certificação" />

      <div className="p-5 max-w-xl">
        <Card className="p-6">
          <CardContent className="p-0">
            <form onSubmit={handleSubmit} className="space-y-4">
              {erros.geral && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">{erros.geral}</p>}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="id">Código do laudo</Label>
                  <Input
                    id="id"
                    placeholder="Ex: TST-1009"
                    value={id}
                    onChange={(e) => {
                      setId(e.target.value);
                      limparErro("id");
                    }}
                    required
                  />
                  <MensagemErro texto={erros.id} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="data">Data do teste</Label>
                  <Input
                    id="data"
                    type="date"
                    max={hojeIso()}
                    value={data}
                    onChange={(e) => {
                      setData(e.target.value);
                      limparErro("data");
                    }}
                    required
                  />
                  <MensagemErro texto={erros.data} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ponto">Ponto de rede testado</Label>
                <Select
                  value={pontoId}
                  onValueChange={(valor) => {
                    setPontoId(valor ?? "");
                    limparErro("ponto");
                  }}
                >
                  <SelectTrigger id="ponto">
                    <SelectValue placeholder="Selecione um ponto" />
                  </SelectTrigger>
                  <SelectContent>
                    {pontos.map((ponto) => (
                      <SelectItem key={ponto.id} value={ponto.id}>
                        {ponto.id} - {nomeDoLocal(ponto.localId, locais)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <MensagemErro texto={erros.ponto} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="norma">Norma</Label>
                <Select
                  value={norma}
                  onValueChange={(valor) => {
                    setNorma(valor ?? "");
                    limparErro("norma");
                  }}
                >
                  <SelectTrigger id="norma">
                    <SelectValue placeholder="Selecione a norma" />
                  </SelectTrigger>
                  <SelectContent>
                    {normasDisponiveis.map((opcao) => (
                      <SelectItem key={opcao} value={opcao}>
                        {opcao}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <MensagemErro texto={erros.norma} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="next">NEXT (dB)</Label>
                  <Input
                    id="next"
                    type="number"
                    step="0.1"
                    placeholder="Ex: 39.2"
                    value={next}
                    onChange={(e) => {
                      setNext(e.target.value);
                      limparErro("next");
                    }}
                    required
                  />
                  <MensagemErro texto={erros.next} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="atenuacao">Atenuação (dB)</Label>
                  <Input
                    id="atenuacao"
                    type="number"
                    step="0.1"
                    placeholder="Ex: 8.4"
                    value={atenuacao}
                    onChange={(e) => {
                      setAtenuacao(e.target.value);
                      limparErro("atenuacao");
                    }}
                    required
                  />
                  <MensagemErro texto={erros.atenuacao} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="tecnico">Técnico responsável</Label>
                  <Select
                    value={tecnicoId}
                    onValueChange={(valor) => {
                      setTecnicoId(valor ?? "");
                      limparErro("tecnico");
                    }}
                    disabled={carregandoResponsaveis || responsaveis.length === 0}
                  >
                    <SelectTrigger id="tecnico" className="w-full">
                      <SelectValue placeholder={carregandoResponsaveis ? "Carregando responsáveis..." : "Selecione um responsável"} />
                    </SelectTrigger>
                    <SelectContent>
                      {responsaveis.map((responsavel) => (
                        <SelectItem key={responsavel.id} value={responsavel.id}>
                          {responsavel.nome} · {ROTULOS_CARGO[responsavel.cargo]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {erroResponsaveis
                    ? <MensagemErro texto={erroResponsaveis} />
                    : !carregandoResponsaveis && responsaveis.length === 0
                      ? <MensagemErro texto="Cadastre um Administrador da Rede ou Técnico da Rede para selecionar como responsável." />
                      : <MensagemErro texto={erros.tecnico} />}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="resultado">Resultado</Label>
                  <Select
                    value={resultado}
                    onValueChange={(valor) => setResultado(valor as Resultado)}
                  >
                    <SelectTrigger id="resultado">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PASS">Aprovado</SelectItem>
                      <SelectItem value="FAIL">Reprovado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="submit" disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</Button>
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

export default AdicionarTeste;