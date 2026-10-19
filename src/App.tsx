import { useEffect, useRef, useState } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import Sidebar from "./components/sidebar";
import { EquipamentosProvider } from "./components/equipamentosprovider";
import { TemaProvider } from "./components/temaprovider";
import Dashboard from "./pages/Dashboard";
import PontosDeRede from "./pages/PontosDeRede";
import PatchPanels from "./pages/PatchPanels";
import Switches from "./pages/Switches";
import Racks from "./pages/Racks";
import TestesCertificacao from "./pages/TestesDeCertificacao";
import Etiquetas from "./pages/Etiquetas";
import Relatorios from "./pages/Relatorios";
import Configuracoes from "./pages/Configuracoes";
import AdicionarLocal from "./pages/adicionarLocal";
import AdicionarRacks from "./pages/adicionarRacks";
import AdicionarSwitch from "./pages/adicionarSwitch";
import AdicionarPatch from "./pages/adicionarPatch";
import AdicionarPonto from "./pages/adicionarPonto";
import AdicionarTeste from "./pages/adicionarTeste";
import EditarSwitch from "./pages/editarSwitch";
import EditarPatch from "./pages/editarPatch";
import EditarPonto from "./pages/editarponto";

function App() {
  // Só controla o menu no celular; no desktop a sidebar é sempre visível
  const [menuAberto, setMenuAberto] = useState(false);

  // Quem rola é o <main>, não a janela. Por isso, ao trocar de página,
  // precisamos voltar o scroll dele para o topo manualmente.
  const mainRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    // TemaProvider: modo claro/escuro. EquipamentosProvider: dados compartilhados entre as páginas.
    <TemaProvider>
      <EquipamentosProvider>
        {/* Container raiz: ocupa EXATAMENTE a altura da tela e não rola. */}
        <div className="flex h-screen overflow-hidden bg-[#f5f7fa]">
          <Sidebar isOpen={menuAberto} onClose={() => setMenuAberto(false)} />

          <div className="flex min-w-0 flex-1 flex-col">
            {/* Barra superior só no celular, com o botão que abre o menu */}
            <div className="flex shrink-0 items-center gap-3 border-b bg-card px-4 py-3 md:hidden">
              <button
                type="button"
                onClick={() => setMenuAberto(true)}
                className="rounded-md p-1.5 text-foreground hover:bg-accent"
                aria-label="Abrir menu"
              >
                <Menu size={22} />
              </button>
              <span className="font-semibold">NetDocs</span>
            </div>

            {/* A ÚNICA área que rola. */}
            <main ref={mainRef} className="min-w-0 flex-1 overflow-y-auto">
              {/* overflow-x-clip: corta excesso lateral sem virar área rolável. */}
              <div className="min-w-0 overflow-x-clip">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/pontos-de-rede" element={<PontosDeRede />} />
                  <Route path="/patch-panels" element={<PatchPanels />} />
                  <Route path="/switches" element={<Switches />} />
                  <Route path="/racks" element={<Racks />} />
                  <Route path="/testes-de-certificacao" element={<TestesCertificacao />} />
                  <Route path="/etiquetas" element={<Etiquetas />} />
                  <Route path="/relatorios" element={<Relatorios />} />
                  <Route path="/configuracoes" element={<Configuracoes />} />
                  <Route path="/configuracoes/adicionar-local" element={<AdicionarLocal />} />
                  <Route path="/configuracoes/adicionar-rack" element={<AdicionarRacks />} />
                  <Route path="/configuracoes/adicionar-switch" element={<AdicionarSwitch />} />
                  <Route path="/configuracoes/adicionar-patch-panel" element={<AdicionarPatch />} />
                  <Route path="/configuracoes/adicionar-ponto" element={<AdicionarPonto />} />
                  <Route path="/configuracoes/adicionar-teste" element={<AdicionarTeste />} />
                  <Route path="/configuracoes/editar-switch/:id" element={<EditarSwitch />} />
                  <Route path="/configuracoes/editar-patch-panel/:id" element={<EditarPatch />} />
                  <Route path="/configuracoes/editar-ponto/:id" element={<EditarPonto />} />
                </Routes>
              </div>
            </main>
          </div>
        </div>
      </EquipamentosProvider>
    </TemaProvider>
  );
}

export default App;