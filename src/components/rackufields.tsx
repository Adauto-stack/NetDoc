import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Erros } from "./equipamentosregra";

interface RackUFieldsProps {
  tamanhoU: number | undefined;
  rackPosicaoU: number | null;
  alturaU: number;
  erros: Erros;
  aoMudarPosicao: (valor: number | null) => void;
  aoMudarAltura: (valor: number) => void;
}

function RackUFields({
  tamanhoU,
  rackPosicaoU,
  alturaU,
  erros,
  aoMudarPosicao,
  aoMudarAltura,
}: RackUFieldsProps) {
  return (
    <div className="space-y-3 rounded-lg border p-3">
      <p className="text-sm font-medium">Instalação física no rack</p>
      {tamanhoU === undefined ? (
        <p className="text-xs text-muted-foreground">Selecione o rack para configurar a posição e a altura.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="alturaU">Altura</Label>
              <Select value={String(alturaU)} onValueChange={(valor) => valor && aoMudarAltura(Number(valor))}>
                <SelectTrigger id="alturaU" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: tamanhoU }, (_, index) => index + 1).map((unidades) => (
                    <SelectItem key={unidades} value={String(unidades)}>{unidades}U</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {erros.alturaU && <p role="alert" className="text-xs text-red-600">{erros.alturaU}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rackPosicaoU">Posição superior</Label>
              <Select
                value={rackPosicaoU === null ? "nao-posicionado" : String(rackPosicaoU)}
                onValueChange={(valor) => aoMudarPosicao(!valor || valor === "nao-posicionado" ? null : Number(valor))}
              >
                <SelectTrigger id="rackPosicaoU" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nao-posicionado">Não posicionar</SelectItem>
                  {Array.from({ length: tamanhoU }, (_, index) => tamanhoU - index).map((unidade) => (
                    <SelectItem key={unidade} value={String(unidade)}>U{unidade}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {erros.rackPosicaoU && <p role="alert" className="text-xs text-red-600">{erros.rackPosicaoU}</p>}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            A posição informada é a unidade superior. Altura {alturaU}U ocupa de U{rackPosicaoU ?? "—"} até U
            {rackPosicaoU === null ? "—" : rackPosicaoU - alturaU + 1}.
          </p>
        </>
      )}
    </div>
  );
}

export default RackUFields;
