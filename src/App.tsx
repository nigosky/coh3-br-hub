import { Route, Routes } from 'react-router-dom';
import { usePortalData } from './context/DataContext';
import { AppShell } from './components/layout/AppShell';
import { PlayerProfileDrawer } from './components/profile/PlayerProfileView';
import { GlobalSearchModal } from './components/search/GlobalSearchModal';
import { ErrorState, LoadingState } from './components/ui/Primitives';
import BattlegroupsPage from './pages/BattlegroupsPage';
import ComparePage from './pages/ComparePage';
import DailyRecapPage from './pages/DailyRecapPage';
import MethodologyPage from './pages/MethodologyPage';
import ModesFactionsPage from './pages/ModesFactionsPage';
import NotFoundPage from './pages/NotFoundPage';
import PlayerProfilePage from './pages/PlayerProfilePage';
import RoadmapPage from './pages/RoadmapPage';
import Teams2v2Page from './pages/Teams2v2Page';
import UnifiedRankingPage from './pages/UnifiedRankingPage';

export function App() {
  const { status, error, refresh } = usePortalData();

  return (
    <AppShell>
      {status === 'loading' ? (
        <LoadingState />
      ) : status === 'error' ? (
        <ErrorState
          message={error ?? 'Falha ao carregar os dados do ranking.'}
          onRetry={() => void refresh()}
        />
      ) : (
        <Routes>
          <Route path="/" element={<UnifiedRankingPage />} />
          <Route path="/times-2v2" element={<Teams2v2Page />} />
          <Route path="/battlegroups" element={<BattlegroupsPage />} />
          <Route path="/boletim" element={<DailyRecapPage />} />
          <Route path="/modos" element={<ModesFactionsPage />} />
          <Route path="/metodologia" element={<MethodologyPage />} />
          <Route path="/comparar" element={<ComparePage />} />
          <Route path="/jogador/:id" element={<PlayerProfilePage />} />
          <Route path="/tracker" element={<RoadmapPage product="tracker" />} />
          <Route path="/radar" element={<RoadmapPage product="radar" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      )}
      <PlayerProfileDrawer />
      <GlobalSearchModal />
    </AppShell>
  );
}

export default App;
