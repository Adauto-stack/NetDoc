import SearchBar from "./searchbar";
import AlternarTema from "./alternartema";

interface LayoutProps {
  Titulo: string;
  descricao: string;
}

// Cabeçalho padrão de todas as páginas: título e descrição, busca e botão de tema.
// Fica fixo no topo ao rolar (sticky), com leve transparência e desfoque.
function Layout({ Titulo, descricao }: LayoutProps) {
  return (
    <header className="sticky top-0 z-20 border-b bg-card/80 px-5 py-4 shadow-sm backdrop-blur-md">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-4">
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="truncate text-2xl font-bold tracking-tight">{Titulo}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{descricao}</p>
        </div>

        {/* no celular a busca desce para a segunda linha; no desktop fica ao lado do título */}
        <div className="order-last w-full md:order-none md:w-80 lg:w-96">
          <SearchBar />
        </div>

        <AlternarTema />
      </div>
    </header>
  );
}

export default Layout;