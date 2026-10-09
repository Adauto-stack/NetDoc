import {
  Cable,
  LayoutDashboard,
  Network,
  Rows3,
  Router,
  StretchHorizontal,
  BookCheck,
  Tags,
  FileChartColumnIncreasing,
  Settings,
} from "lucide-react";
import SidebarLink, { type ItemDeMenu } from "./sidebarlink";

const menuPrincipal: ItemDeMenu[] = [
  { name: "Dashboard", icon: LayoutDashboard, path: "/" },
  { name: "Pontos de Rede", icon: Network, path: "/pontos-de-rede" },
  { name: "Patch Panels", icon: Rows3, path: "/patch-panels" },
  { name: "Switches", icon: Router, path: "/switches" },
  { name: "Racks", icon: StretchHorizontal, path: "/racks" },
  { name: "Testes de Certificação", icon: BookCheck, path: "/testes-de-certificacao" },
  { name: "Etiquetas", icon: Tags, path: "/etiquetas" },
  { name: "Relatórios", icon: FileChartColumnIncreasing, path: "/relatorios" },
];

const menuSistema: ItemDeMenu[] = [
  { name: "Configurações", icon: Settings, path: "/configuracoes" },
];

function TituloDeSecao({ texto }: { texto: string }) {
  return (
    <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-slate-500">
      {texto}
    </p>
  );
}

function SideBar() {
  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col bg-[#111f38] text-white">
      {/* Marca */}
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-950/50">
          <Cable size={20} strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <h1 className="text-base font-semibold leading-tight">NetDocs</h1>
          <p className="truncate text-xs text-slate-400">E.E.E.P Rita Aguiar Barbosa</p>
        </div>
      </div>

      {/* Navegação */}
      <nav className="flex-1 space-y-6 overflow-y-auto p-3 pt-5">
        <div>
          <TituloDeSecao texto="Menu" />
          <div className="space-y-1">
            {menuPrincipal.map((item) => (
              <SidebarLink key={item.path} {...item} />
            ))}
          </div>
        </div>

        <div>
          <TituloDeSecao texto="Administração" />
          <div className="space-y-1">
            {menuSistema.map((item) => (
              <SidebarLink key={item.path} {...item} />
            ))}
          </div>
        </div>
      </nav>

      {/* Rodapé */}
      <div className="border-t border-white/10 px-5 py-4 text-xs text-slate-500">
        <p>NetDocs v0.1</p>
        <p className="mt-0.5">Norma TIA-568.2-D</p>
      </div>
    </aside>
  );
}

export default SideBar;