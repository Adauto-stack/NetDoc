import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import type { LocalRegistro } from "./infraestruturaservice";
import { rotuloDoLocal } from "./localutils";

interface LocalComboboxProps {
  id: string;
  value: string;
  onChange: (valor: string) => void;
  erro?: string;
  locais: LocalRegistro[];
}

// Campo de local: o usuário pode digitar ou escolher da lista de sugestões.
// A validação (local existe ou não) fica a cargo do formulário, no envio.
function LocalCombobox({ id, value, onChange, erro, locais }: LocalComboboxProps) {
  const listaId = `${id}-opcoes`;

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Local</Label>
      <Input
        id={id}
        list={listaId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Digite ou selecione um local"
        autoComplete="off"
        aria-invalid={!!erro}
      />
      <datalist id={listaId}>
        {locais.map((local) => (
          <option key={local.id} value={rotuloDoLocal(local)} />
        ))}
      </datalist>
      {erro && <p className="text-sm text-red-600">{erro}</p>}
    </div>
  );
}

export default LocalCombobox;