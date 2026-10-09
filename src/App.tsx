import Sidebar from './components/sidebar';
import { Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import PontosDeRede from './pages/PontosDeRede';
import PatchPanels from './pages/PatchPanels';
import Switches from './pages/Switches';
import Racks from './pages/Racks';
import TestesCertificacao from './pages/TestesDeCertificacao';
import Etiquetas from './pages/Etiquetas';
import Relatorios from './pages/Relatorios';
import Configuracoes from './pages/Configuracoes';
import AdicionarPonto from './pages/adicionarPonto';
import AdicionarLocal from './pages/adicionarLocal';
import AdicionarRacks from './pages/adicionarRacks';
import AdicionarSwitch from './pages/adicionarSwitch';
import AdicionarPatch from './pages/adicionarPatch';
import AdicionarTeste from './pages/adicionarTeste';


function App() {
  return (
    <div className="min-h-screen bg-[#f5f7fa] flex">

      <Sidebar />

      <main className="flex-1">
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
          <Route path="/adicionarPonto" element={<AdicionarPonto />} />
          <Route path="/configuracoes" element={<Configuracoes />} />
          <Route path="/configuracoes/adicionar-local" element={<AdicionarLocal />} />
          <Route path="/configuracoes/adicionar-rack" element={<AdicionarRacks />} />
          <Route path="/configuracoes/adicionar-switch" element={<AdicionarSwitch />} />
          <Route path="/configuracoes/adicionar-patch-panel" element={<AdicionarPatch />} />
          <Route path="/configuracoes/adicionar-ponto" element={<AdicionarPonto />} />
          <Route path="/configuracoes/adicionar-teste" element={<AdicionarTeste />} />

        </Routes>
      </main>

    </div>
  );
}

export default App;