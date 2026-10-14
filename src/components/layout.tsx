import SearchBar from "./searchbar";

interface LayoutProps {
  Titulo: string;
  descricao: string;
}

// Cabeçalho padrão de todas as páginas: título + descrição à esquerda, busca à direita
function Layout({ Titulo, descricao }: LayoutProps) {
  return (
    <header className="w-full max-w-full overflow-x-hidden border-b bg-white px-3 py-4 sm:px-6">
      <div className="flex w-full flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{Titulo}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{descricao}</p>
        </div>

        <div className="w-full md:w-auto md:max-w-xs">
          <SearchBar />
        </div>
      </div>
    </header>
  );
}

export default Layout;