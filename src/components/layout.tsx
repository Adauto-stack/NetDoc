import SearchBar from "./searchbar";

interface LayoutProps {
  Titulo: string;
  descricao: string;
}

// Cabeçalho padrão de todas as páginas: título + descrição à esquerda, busca à direita
function Layout({ Titulo, descricao }: LayoutProps) {
  return (
    <header className="border-b bg-white px-6 py-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{Titulo}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{descricao}</p>
        </div>

        <SearchBar />
      </div>
    </header>
  );
}

export default Layout;