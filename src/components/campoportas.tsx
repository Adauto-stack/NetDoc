import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { PORTAS_MAX, PORTAS_MIN } from "./equipamentosregra";
import MensagemErro from "@/components/mensagemerro";

interface CampoPortasProps {
  id: string;
  valor: string;
  aoMudar: (valor: string) => void;
  erro?: string;
  sugestoes: number[]; // tamanhos comuns do tipo de equipamento
}

function CampoPortas({ id, valor, aoMudar, erro, sugestoes }: CampoPortasProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Total de portas</Label>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={PORTAS_MIN}
        max={PORTAS_MAX}
        step={1}
        placeholder={`Ex: ${sugestoes[sugestoes.length > 1 ? 1 : 0]}`}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        aria-invalid={!!erro}
      />

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Modelos comuns:</span>
        {sugestoes.map((quantidade) => (
          <button
            key={quantidade}
            type="button"
            onClick={() => aoMudar(String(quantidade))}
            className={`rounded-md border px-2 py-0.5 text-xs font-medium transition-colors ${
              valor === String(quantidade)
                ? "border-blue-600 bg-blue-50 text-blue-700"
                : "border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {quantidade}
          </button>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        Mínimo de {PORTAS_MIN} e máximo de {PORTAS_MAX} portas.
      </p>
      <MensagemErro texto={erro} />
    </div>
  );
}

export default CampoPortas;