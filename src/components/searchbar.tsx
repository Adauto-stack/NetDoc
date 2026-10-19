import { useEffect, useRef } from "react";
import { Search } from "lucide-react";

function campoDeTexto(alvo: EventTarget | null) {
  const el = alvo as HTMLElement | null;
  return !!el && (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable);
}

function SearchBar() {
  const campo = useRef<HTMLInputElement>(null);

  // Atalho: a tecla "/" leva o cursor para a busca (menos quando já se está digitando em outro campo)
  useEffect(() => {
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key !== "/" || evento.ctrlKey || evento.metaKey || evento.altKey) return;
      if (campoDeTexto(evento.target)) return;
      evento.preventDefault();
      campo.current?.focus();
    }

    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, []);

  return (
    <div className="relative w-full">
      <Search
        size={18}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
      />

      <input
        ref={campo}
        type="text"
        role="searchbox"
        aria-label="Pesquisar"
        placeholder="Pesquisar..."
        autoComplete="off"
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.blur();
        }}
        className="peer h-11 w-full rounded-xl border border-transparent bg-muted/70 pl-11 pr-12 text-sm text-foreground outline-none transition placeholder:text-muted-foreground hover:bg-muted focus:border-blue-500 focus:bg-card focus:ring-4 focus:ring-blue-500/15"
      />

      {/* dica do atalho: some ao focar, ao digitar e em telas de toque */}
      <kbd className="pointer-events-none absolute right-3 top-1/2 block -translate-y-1/2 select-none rounded-md border bg-card px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground shadow-sm peer-focus:hidden peer-[:not(:placeholder-shown)]:hidden [@media(hover:none)]:hidden">
        /
      </kbd>
    </div>
  );
}

export default SearchBar;