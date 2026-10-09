import { NavLink } from "react-router-dom";
import type { LucideIcon } from "lucide-react";

export interface ItemDeMenu {
  name: string;
  icon: LucideIcon;
  path: string;
}

function SidebarLink({ name, icon: Icon, path }: ItemDeMenu) {
  return (
    <NavLink
      to={path}
      end={path === "/"}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
          isActive
            ? "bg-blue-600 text-white shadow-sm shadow-blue-950/40"
            : "text-slate-300 hover:bg-white/5 hover:text-white"
        }`
      }
    >
      <Icon size={18} strokeWidth={1.8} />
      <span>{name}</span>
    </NavLink>
  );
}

export default SidebarLink;