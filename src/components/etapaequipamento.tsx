import { useState } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import type { PontoAdmin } from "./pontosadmindata";
import { useEquipamentos } from "./equipamentoscontexto";
import { nomeDoLocal } from "./localutils";
import PainelPortas from "./painelportas";
import MensagemErro from "./mensagemerro";

interface OpcaoDeEquipamento {
  id: string;
  rotulo: string;
}

interface EtapaEquipamentoProps {
  tipo: "switch" | "patch";
  opcoes: OpcaoDeEquipamento[];
  equipamentoId: string;
  aoMudarEquipamento: (id: string) => void;
  total?: number; // total de portas do equipamento escolhido
  titulo: string; // título mostrado no painel
  ocupacao: Map<number, PontoAdmin>; // portas já usadas por OUTROS pontos
  porta: number | null;
  aoEscolherPorta: (porta: number) => void;
  erroEquipamento?: string;
  erroPorta?: string;
}

// Etapa do cadastro de ponto: escolher o equipamento e depois clicar numa porta livre
function EtapaEquipamento({
  tipo,
  opcoes,
  equipamentoId,
  aoMudarEquipamento,
  total,
  titulo,
  ocupacao,
  porta,
  aoEscolherPorta,
  erroEquipamento,
  erroPorta,
}: EtapaEquipamentoProps) {
  const [aviso, setAviso] = useState<string | null>(null);
  const { locais } = useEquipamentos();

  const nome = tipo === "switch" ? "switch" : "patch panel";
  const idDoCampo = `equipamento-${tipo}`;

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor={idDoCampo}>{tipo === "switch" ? "Switch" : "Patch panel"}</Label>
        <Select
          value={equipamentoId}
          onValueChange={(valor) => {
            setAviso(null);
            aoMudarEquipamento(valor ?? "");
          }}
        >
          <SelectTrigger id={idDoCampo} className="h-10 w-full">
            <SelectValue placeholder={`Selecione o ${nome}`} />
          </SelectTrigger>
          <SelectContent>
            {opcoes.map((opcao) => (
              <SelectItem key={opcao.id} value={opcao.id}>
                {opcao.rotulo}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {opcoes.length === 0 && (
          <p className="text-sm text-amber-700">
            Nenhum {nome} cadastrado. Cadastre em Configurações → Equipamentos.
          </p>
        )}
        <MensagemErro texto={erroEquipamento} />
      </div>

      {total === undefined ? (
        <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          Selecione um {nome} para ver as portas.
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm font-medium">Escolha a porta do {nome}</p>

          <PainelPortas
            tipo={tipo}
            titulo={titulo}
            total={total}
            ocupacao={ocupacao}
            selecionada={porta}
            aoSelecionar={(numero) => {
              setAviso(null);
              aoEscolherPorta(numero);
            }}
            modoSelecao
            aoClicarOcupada={(numero, ponto) =>
              setAviso(
                `A porta ${numero} já está associada ao ponto ${ponto.id} (${nomeDoLocal(ponto.localId, locais)}). Escolha outra porta.`
              )
            }
          />

          {porta !== null ? (
            <p className="text-sm">
              Porta escolhida: <strong>{porta}</strong>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Clique em uma porta disponível.</p>
          )}

          {aviso && (
            <p role="status" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {aviso}
            </p>
          )}
          <MensagemErro texto={erroPorta} />
        </div>
      )}
    </div>
  );
}

export default EtapaEquipamento;