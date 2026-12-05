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
  Laptop,
  Settings,
  Waypoints,
  History,
  LogOut,
  Users,
  Wrench,
} from "lucide-react";
import SidebarLink, { type ItemDeMenu } from "./sidebarlink";
import { ROTULOS_CARGO, type Usuario } from "./authcontext";

const menuPrincipal: ItemDeMenu[] = [
  { name: "Dashboard", icon: LayoutDashboard, path: "/" },
  {name : "Topologia", icon: Waypoints, path: "/topologia"},
  { name: "Pontos de Rede", icon: Network, path: "/pontos-de-rede" },
  { name: "Patch Panels", icon: Rows3, path: "/patch-panels" },
  { name: "Switches", icon: Router, path: "/switches" },
  { name: "Racks", icon: StretchHorizontal, path: "/racks" },
  { name: "Dispositivos", icon: Laptop, path: "/dispositivos" },
  { name: "Manutenção", icon: Wrench, path: "/manutencao" },
  { name: "Testes de Certificação", icon: BookCheck, path: "/testes-de-certificacao" },
  { name: "Etiquetas", icon: Tags, path: "/etiquetas" },
  { name: "Relatórios", icon: FileChartColumnIncreasing, path: "/relatorios" }
  
];

const menuSistema: ItemDeMenu[] = [
  { name: "Usuários", icon: Users, path: "/usuarios" },
  { name: "Histórico", icon: History, path: "/historico" },
  { name: "Configurações", icon: Settings, path: "/configuracoes" },
];

function TituloDeSecao({ texto }: { texto: string }) {
  return (
    <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-slate-500">
      {texto}
    </p>
  );
}

function SideBar({ isOpen, onClose, usuario, onSair }: {
  isOpen: boolean;
  onClose: () => void;
  usuario: Usuario;
  onSair: () => void;
}) {
  const podeAdministrar = usuario.cargo === "administrador" || usuario.cargo === "gerente";
  const itensSistema = menuSistema.filter((item) =>
    item.name === "Usuários" ? podeAdministrar : usuario.cargo !== "visualizador",
  );
  const renderContent = () => (
    <>
      {/* Marca */}
      <div className="flex shrink-0 items-center gap-3 border-b border-white/10 px-5 py-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-950/50">
          <Cable size={20} strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <h1 className="text-base font-semibold leading-tight">NetDocs</h1>
          <p className="truncate text-xs text-slate-400">E.E.E.P Rita Aguiar Barbosa</p>
        </div>
      </div>

      {/* Navegação (rola sozinha se a tela for baixa) */}
      <nav className="min-h-0 flex-1 space-y-6 overflow-y-auto p-3 pt-5">
        <div>
          <TituloDeSecao texto="Menu" />
          <div className="space-y-1">
            {menuPrincipal.map((item) => (
              <SidebarLink key={item.path} {...item} onClick={onClose} />
            ))}
          </div>
        </div>

        {itensSistema.length > 0 && <div>
          <TituloDeSecao texto="Administração" />
          <div className="space-y-1">
            {itensSistema.map((item) => (
              <SidebarLink key={item.path} {...item} onClick={onClose} />
            ))}
          </div>
        </div>}
      </nav>

      {/* Rodapé */}
      <div className="shrink-0 border-t border-white/10 px-4 py-3">
        <p className="truncate text-sm font-medium text-white">{usuario.nome}</p>
        <p className="mt-0.5 text-xs text-slate-400">{ROTULOS_CARGO[usuario.cargo]}</p>
        <button type="button" onClick={onSair} className="mt-3 flex items-center gap-2 text-xs text-slate-400 transition hover:text-white">
          <LogOut size={14} /> Sair da conta
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop: sem sticky e sem altura própria. Ela é filha do container
          h-screen do App, então estica de ponta a ponta sozinha. */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#111f38] text-white md:flex">
        {renderContent()}
      </aside>

      {/* Mobile: fundo escurecido que fecha o menu ao clicar fora */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Mobile: menu deslizante */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#111f38] text-white transition-transform duration-200 md:hidden ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {renderContent()}
      </aside>
    </>
  );
}

export default SideBar;