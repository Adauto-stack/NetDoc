import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import Sidebar from "./components/sidebar";
import { EquipamentosProvider } from "./components/equipamentosprovider";
import { TemaProvider } from "./components/temaprovider";
import Dashboard from "./pages/Dashboard";
import PontosDeRede from "./pages/PontosDeRede";
import PontoRedeDetalhe from "./pages/PontoRedeDetalhe";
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
import EditarLocal from "./pages/editarLocal";
import EditarRack from "./pages/editarRack";
import Acesso from "./pages/acesso";
import Usuarios from "./pages/usuarios";
import Dispositivos from "./pages/dispositivos";
import Historico from "./pages/Historico";
import Layout from "./components/layout";
import { AuthProvider } from "./components/authprovider";
import { useAuth } from "./components/useauth";

const Topologia = lazy(() => import("./pages/topologia"));
const Manutencao = lazy(() => import("./pages/Manutencao"));
function App() {
  return (
    <TemaProvider>
      <AuthProvider>
        <Aplicacao />
      </AuthProvider>
    </TemaProvider>
  );
}

function Aplicacao() {
  const { usuario, carregando, sair, erroSessao } = useAuth();
  const [erroSaida, setErroSaida] = useState<string | null>(null);
  // Só controla o menu no celular; no desktop a sidebar é sempre visível
  const [menuAberto, setMenuAberto] = useState(false);

  // Quem rola é o <main>, não a janela. Por isso, ao trocar de página,
  // precisamos voltar o scroll dele para o topo manualmente.
  const mainRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  if (carregando) return <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">Verificando sessão...</div>;
  if (!usuario) {
    return (
      <>
        {erroSessao && <div role="alert" className="fixed inset-x-4 top-3 z-50 mx-auto max-w-lg rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">{erroSessao}</div>}
        <Acesso />
      </>
    );
  }
  const podeGerenciar = usuario.cargo !== "visualizador";
  const semPermissao = <div className="p-8 text-center text-sm text-muted-foreground">Seu cargo não permite acessar esta área.</div>;
  async function encerrarSessao() {
    try {
      await sair();
      setErroSaida(null);
    } catch (error) {
      setErroSaida(error instanceof Error ? error.message : "Não foi possível encerrar a sessão.");
    }
  }

  return (
      <EquipamentosProvider>
        {/* Container raiz: ocupa EXATAMENTE a altura da tela e não rola. */}
        <div className="flex h-screen overflow-hidden bg-[#f5f7fa]">
          <Sidebar isOpen={menuAberto} onClose={() => setMenuAberto(false)} usuario={usuario} onSair={() => { void encerrarSessao(); }} />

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
              {(erroSaida || erroSessao) && <p role="alert" className="mx-5 mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">{erroSaida ?? erroSessao}</p>}
              {/* overflow-x-clip: corta excesso lateral sem virar área rolável. */}
              <div className="min-w-0 overflow-x-clip">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/pontos-de-rede/:id" element={<PontoRedeDetalhe />} />
                  <Route path="/pontos-de-rede" element={<PontosDeRede />} />
                  <Route
                    path="/dispositivos"
                    element={<><Layout Titulo="Dispositivos da Rede" descricao="Inventário de equipamentos finais e dispositivos de rede" /><div className="p-5"><Dispositivos /></div></>}
                  />
                  <Route
                    path="/manutencao"
                    element={
                      <Suspense fallback={<p className="p-5 text-sm text-muted-foreground">Carregando manutenção...</p>}>
                        <Manutencao />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/topologia"
                    element={
                      <Suspense fallback={<p className="p-5 text-sm text-muted-foreground">Carregando topologia...</p>}>
                        <Topologia />
                      </Suspense>
                    }
                  />
                  <Route path="/patch-panels" element={<PatchPanels />} />
                  <Route path="/switches" element={<Switches />} />
                  <Route path="/racks" element={<Racks />} />
                  <Route path="/testes-de-certificacao" element={<TestesCertificacao />} />
                  <Route path="/etiquetas" element={<Etiquetas />} />
                  <Route path="/relatorios" element={<Relatorios />} />
                  <Route path="/usuarios" element={podeGerenciar ? <Usuarios /> : semPermissao} />
                  <Route path="/historico" element={podeGerenciar ? <Historico /> : semPermissao} />
                  <Route path="/configuracoes" element={podeGerenciar ? <Configuracoes /> : semPermissao} />
                  <Route path="/configuracoes/adicionar-local" element={podeGerenciar ? <AdicionarLocal /> : semPermissao} />
                  <Route path="/configuracoes/adicionar-rack" element={podeGerenciar ? <AdicionarRacks /> : semPermissao} />
                  <Route path="/configuracoes/editar-local/:id" element={podeGerenciar ? <EditarLocal /> : semPermissao} />
                  <Route path="/configuracoes/editar-rack/:id" element={podeGerenciar ? <EditarRack /> : semPermissao} />
                  <Route path="/configuracoes/adicionar-switch" element={podeGerenciar ? <AdicionarSwitch /> : semPermissao} />
                  <Route path="/configuracoes/adicionar-patch-panel" element={podeGerenciar ? <AdicionarPatch /> : semPermissao} />
                  <Route path="/configuracoes/adicionar-ponto" element={podeGerenciar ? <AdicionarPonto /> : semPermissao} />
                  <Route path="/configuracoes/adicionar-teste" element={podeGerenciar ? <AdicionarTeste /> : semPermissao} />
                  <Route path="/configuracoes/editar-switch/:id" element={podeGerenciar ? <EditarSwitch /> : semPermissao} />
                  <Route path="/configuracoes/editar-patch-panel/:id" element={podeGerenciar ? <EditarPatch /> : semPermissao} />
                  <Route path="/configuracoes/editar-ponto/:id" element={podeGerenciar ? <EditarPonto /> : semPermissao} />

                </Routes>
              </div>
            </main>
          </div>
      </div>
    </EquipamentosProvider>
    );
}

export default App;