import { TabsTrigger } from "@/components/ui/tabs";
import type { LucideIcon } from "lucide-react";

interface AbaConfiguracaoProps {
  value: string;
  label: string;
  icon: LucideIcon;
}

// Aba em estilo "sublinhado": texto cinza, e azul com linha embaixo quando ativa
function AbaConfiguracao({ value, label, icon: Icon }: AbaConfiguracaoProps) {
  return (
    <TabsTrigger
      value={value}
      className="h-auto flex-none gap-2 rounded-none border-0 border-b-2 border-transparent bg-transparent px-1 pb-3 pt-2 text-sm font-medium text-slate-500 shadow-none transition-colors hover:text-slate-900 data-[state=active]:border-blue-600 data-[state=active]:bg-transparent data-[state=active]:text-blue-600 data-[state=active]:shadow-none"
    >
      <Icon size={16} strokeWidth={2} />
      {label}
    </TabsTrigger>
  );
}

export default AbaConfiguracao;