import { Route, Routes } from 'react-router-dom';
import { EnvironmentPage } from '../features/environments/EnvironmentPage.tsx';
import { HomePage } from '../features/home/HomePage.tsx';
import { JourneyPage, PhasePage, StepPage } from '../features/journey/JourneyPages.tsx';
import { SearchPage } from '../features/search/SearchPage.tsx';
import { HelpPage } from '../features/support/HelpPage.tsx';
import { NotFoundPage } from '../features/support/NotFoundPage.tsx';
import { PreferencesPage } from '../features/support/PreferencesPage.tsx';
import { AppShell } from './AppShell.tsx';

const CATALOG_ENVIRONMENTS = ['academia', 'explorador', 'laboratorio', 'auditoria', 'biblioteca'];

/** Rotas hash (UX01 a UX21). Rotas de detalhe de ambientes sem conteúdo caem em UX21. */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="jornada" element={<JourneyPage />} />
        <Route path="jornada/fases/:order" element={<PhasePage />} />
        <Route path="jornada/etapas/:stepId" element={<StepPage />} />
        {CATALOG_ENVIRONMENTS.map((id) => (
          <Route key={id} path={id} element={<EnvironmentPage id={id} />} />
        ))}
        <Route path="buscar" element={<SearchPage />} />
        <Route path="preferencias" element={<PreferencesPage />} />
        <Route path="ajuda" element={<HelpPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
