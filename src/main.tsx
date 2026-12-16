import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import './styles/index.css';
import catalogJson from '../content/metadata/catalog.json';
import { parseCatalog } from './domain/catalog/validate.ts';
import { AppProviders } from './app/AppProviders.tsx';
import { AppRoutes } from './app/AppRoutes.tsx';
import { createDefaultServices } from './app/services.tsx';
import { LocalStoragePreferencesRepository } from './infrastructure/localstorage/preferencesRepository.ts';
import { applyTheme, systemTheme } from './shared/theme.ts';

// Aplica o tema antes da primeira renderização para evitar clarão de tema incorreto.
applyTheme(new LocalStoragePreferencesRepository().load().theme ?? systemTheme());

const container = document.getElementById('root');
if (!container) throw new Error('Elemento #root não encontrado.');

const catalog = parseCatalog(catalogJson);

createRoot(container).render(
  <StrictMode>
    {catalog.ok ? (
      <HashRouter>
        <AppProviders services={createDefaultServices(catalog.value)}>
          <AppRoutes />
        </AppProviders>
      </HashRouter>
    ) : (
      <main className="p-6" role="alert">
        <h1 className="type-page-title">Não foi possível carregar o catálogo</h1>
        <p className="type-body-reading mt-2">
          O catálogo de conteúdo desta versão está inválido. Recarregue a página; se persistir,
          aguarde uma nova versão do Hub.
        </p>
      </main>
    )}
  </StrictMode>,
);
