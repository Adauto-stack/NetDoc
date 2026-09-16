import { NavLink } from 'react-router-dom';
import { LayoutDashboard } from 'lucide-react';
import { Network } from 'lucide-react';
import { Rows3 } from 'lucide-react';
import { Router } from 'lucide-react';
import { StretchHorizontal } from 'lucide-react';
import { BookCheck } from 'lucide-react';
import { Tags } from 'lucide-react';
import { FileChartColumnIncreasing } from 'lucide-react';
import { Settings } from 'lucide-react';
interface SidebarProps {
  open: boolean;
  onToggle: () => void;
}

function SideBar(_props: SidebarProps) {
  const menuItems = [
    {
      name: "Dashboard",
      icon: LayoutDashboard,
      path: "/",
    },
    {
      name: "Pontos de Rede",
      icon: Network,
      path: "/pontos-de-rede",
    },
    {
      name: "Patch Panels",
      icon: Rows3,
      path: "/patch-panels",
    },
    {
      name: "Switches",
      icon: Router,
      path: "/switches",
    },
    {
      name: "Racks",
      icon: StretchHorizontal,
      path: "/racks",
    },
    {
      name: "Testes de Certificação",
      icon: BookCheck,
      path: "/testes-de-certificacao",
    },
    {
      name: "Etiquetas",
      icon: Tags,
      path: "/etiquetas",
    },
    {
      name: "Relatórios",
      icon: FileChartColumnIncreasing,
      path: "/relatorios",
    },
    {
      name: "Configurações",
      icon: Settings,
      path: "/configuracoes",
    }
  ];

  return (
    <aside className="w-60 min-h-screen bg-[#111f38] text-white flex flex-col shrink-0">
      {/* Logo e botão de fechar alinhados ao centro verticalmente */}
      <div className="p-5 border-b border-white/10 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold leading-tight">
            NetDocs
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            E.E.E.P Rita Aguiar Barbosa
          </p>
        </div>
      </div>

      {/* Menu de navegação */}
      <nav className="p-3 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `
                w-full
                flex
                items-center
                gap-3
                px-3
                py-2.5
                rounded-lg
                text-sm
                transition-colors
                ${isActive
                  ? "bg-white/10 text-white font-medium"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
                }
              `
              }
            >
              <Icon size={17} strokeWidth={1.8} />

              <span>
                {item.name}
              </span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}

export default SideBar;