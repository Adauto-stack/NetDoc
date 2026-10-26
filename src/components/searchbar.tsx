import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, LoaderCircle, Search, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface ResultadoBusca {
  id: string;
  tipo: string;
  titulo: string;
  subtitulo: string;
  href: string;
}

function campoDeTexto(alvo: EventTarget | null) {
  const el = alvo as HTMLElement | null;
  return !!el && (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable);
}

function SearchBar() {
  const campo = useRef<HTMLInputElement>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const navegar = useNavigate();
  const [termo, setTermo] = useState("");
  const [resultados, setResultados] = useState<ResultadoBusca[]>([]);
  const [selecionado, setSelecionado] = useState<ResultadoBusca | null>(null);
  const [aberto, setAberto] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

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

  useEffect(() => {
    if (!aberto || termo.trim().length < 2) {
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setCarregando(true);
      setErro(null);
      fetch(`/api/busca?q=${encodeURIComponent(termo.trim())}`, {
        credentials: "same-origin",
        signal: controller.signal,
      })
        .then(async (response) => {
          let body: { data?: ResultadoBusca[]; mensagem?: string };
          try {
            body = await response.json() as { data?: ResultadoBusca[]; mensagem?: string };
          } catch {
            throw new Error("Não foi possível interpretar a resposta da pesquisa.");
          }
          if (!response.ok) throw new Error(body.mensagem ?? "Falha ao pesquisar.");
          setResultados(body.data ?? []);
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          setErro(error instanceof Error ? error.message : "Não foi possível pesquisar.");
        })
        .finally(() => setCarregando(false));
    }, 220);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [aberto, termo]);

  useEffect(() => {
    function fecharFora(event: PointerEvent) {
      if (!raiz.current?.contains(event.target as Node)) {
        setAberto(false);
        setSelecionado(null);
      }
    }
    document.addEventListener("pointerdown", fecharFora);
    return () => document.removeEventListener("pointerdown", fecharFora);
  }, []);

  return (
    <div ref={raiz} className="relative w-full">
      <Search
        size={18}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
      />

      <input
        ref={campo}
        type="text"
        role="searchbox"
        aria-label="Pesquisar"
        placeholder="Pesquisar... (ex.: usuarios: nome)"
        value={termo}
        autoComplete="off"
        onChange={(event) => { setTermo(event.target.value); setResultados([]); setErro(null); setSelecionado(null); setAberto(true); }}
        onFocus={() => setAberto(true)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setAberto(false);
            setSelecionado(null);
            e.currentTarget.blur();
          }
          if (e.key === "Enter" && resultados[0]) setSelecionado(resultados[0]);
        }}
        className="peer h-11 w-full rounded-xl border border-transparent bg-muted/70 pl-11 pr-12 text-sm text-foreground outline-none transition placeholder:text-muted-foreground hover:bg-muted focus:border-blue-500 focus:bg-card focus:ring-4 focus:ring-blue-500/15"
      />

      {/* dica do atalho: some ao focar, ao digitar e em telas de toque */}
      <kbd className="pointer-events-none absolute right-3 top-1/2 block -translate-y-1/2 select-none rounded-md border bg-card px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground shadow-sm peer-focus:hidden peer-[:not(:placeholder-shown)]:hidden [@media(hover:none)]:hidden">
        /
      </kbd>

      {aberto && (termo.trim().length > 0 || selecionado) && (
        <div className="absolute right-0 top-full z-50 mt-2 max-h-[min(70vh,32rem)] w-full overflow-y-auto rounded-xl border bg-popover text-popover-foreground shadow-xl md:w-[min(34rem,90vw)]">
          {selecionado ? (
            <div className="p-4">
              <button type="button" onClick={() => setSelecionado(null)} className="mb-4 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                <X size={14} /> Voltar aos resultados
              </button>
              <p className="text-xs font-medium uppercase tracking-wide text-blue-500">{selecionado.tipo}</p>
              <h2 className="mt-1 text-lg font-semibold">{selecionado.titulo}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{selecionado.subtitulo}</p>
              <button
                type="button"
                onClick={() => { navegar(selecionado.href); setAberto(false); setSelecionado(null); }}
                className="mt-4 flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Abrir seção <ArrowUpRight size={15} />
              </button>
            </div>
          ) : (
            <>
              {carregando && <p className="flex items-center gap-2 px-4 py-3 text-sm text-muted-foreground"><LoaderCircle size={15} className="animate-spin" /> Pesquisando...</p>}
              {erro && <p role="alert" className="px-4 py-3 text-sm text-red-500">{erro}</p>}
              {!carregando && !erro && resultados.length === 0 && termo.trim().length >= 2 && (
                <p className="px-4 py-4 text-sm text-muted-foreground">Nenhum resultado. Use filtros como <code>usuarios:</code>, <code>locais:</code>, <code>racks:</code> ou <code>switches:</code>.</p>
              )}
              {resultados.length > 0 && (
                <ul className="divide-y">
                  {resultados.map((resultado) => (
                    <li key={`${resultado.tipo}-${resultado.id}`}>
                      <button type="button" onClick={() => setSelecionado(resultado)} className="w-full px-4 py-3 text-left transition hover:bg-accent">
                        <span className="flex items-center justify-between gap-3">
                          <span className="truncate text-sm font-medium">{resultado.titulo}</span>
                          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{resultado.tipo}</span>
                        </span>
                        <span className="mt-1 block truncate text-xs text-muted-foreground">{resultado.subtitulo}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default SearchBar;