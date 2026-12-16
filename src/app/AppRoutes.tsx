import { Route, Routes } from 'react-router-dom';
import { AuditLinePage, AuditPage } from '../features/e14/AuditPages.tsx';
import { LabEvidencePage, LabLinePage, LabPage } from '../features/e14/LabPages.tsx';
import {
  AcademyIndexPage,
  AuditIndexPage,
  ExplorerEntryPage,
  ExplorerIndexPage,
  LabIndexPage,
  LessonPage,
  LibraryIndexPage,
  LibraryResourcePage,
} from '../features/e14/ReferencePages.tsx';
import { HomePage } from '../features/home/HomePage.tsx';
import { JourneyPage, PhasePage, StepPage } from '../features/journey/JourneyPages.tsx';
import { SearchPage } from '../features/search/SearchPage.tsx';
import { HelpPage } from '../features/support/HelpPage.tsx';
import { NotFoundPage } from '../features/support/NotFoundPage.tsx';
import { PreferencesPage } from '../features/support/PreferencesPage.tsx';
import { AppShell } from './AppShell.tsx';

/** Rotas hash (UX01 a UX21). Rotas de detalhe inexistentes caem em UX21 (não encontrado). */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="jornada" element={<JourneyPage />} />
        <Route path="jornada/fases/:order" element={<PhasePage />} />
        <Route path="jornada/etapas/:stepId" element={<StepPage />} />
        <Route path="academia" element={<AcademyIndexPage />} />
        <Route path="academia/AC-14" element={<LessonPage />} />
        <Route path="explorador" element={<ExplorerIndexPage />} />
        <Route path="explorador/:slug" element={<ExplorerEntryPage />} />
        <Route path="laboratorio" element={<LabIndexPage />} />
        <Route path="laboratorio/LAB-14" element={<LabPage />} />
        <Route path="laboratorio/LAB-14/linhas/:exampleId" element={<LabLinePage />} />
        <Route path="laboratorio/LAB-14/evidencias" element={<LabEvidencePage />} />
        <Route path="auditoria" element={<AuditIndexPage />} />
        <Route path="auditoria/AUD-14" element={<AuditPage />} />
        <Route path="auditoria/AUD-14/linhas/:exampleId" element={<AuditLinePage />} />
        <Route path="biblioteca" element={<LibraryIndexPage />} />
        <Route path="biblioteca/BIB-14-01" element={<LibraryResourcePage />} />
        <Route path="buscar" element={<SearchPage />} />
        <Route path="preferencias" element={<PreferencesPage />} />
        <Route path="ajuda" element={<HelpPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
