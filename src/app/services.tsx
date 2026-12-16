import { createContext, useContext, useMemo } from 'react';
import type { ReactNode } from 'react';
import type { PreferencesRepository, SessionRepository } from '../application/ports.ts';
import { buildSearchIndex } from '../application/search.ts';
import type { SearchEntry } from '../application/search.ts';
import type { CatalogRelease } from '../domain/catalog/schema.ts';
import { loadE14Content } from './e14Content.ts';
import { IndexedDbSessionRepository } from '../infrastructure/indexeddb/sessionRepository.ts';
import { LocalStoragePreferencesRepository } from '../infrastructure/localstorage/preferencesRepository.ts';

export interface AppServices {
  catalog: CatalogRelease;
  sessions: SessionRepository;
  preferences: PreferencesRepository;
  now: () => Date;
  newId: () => string;
}

export function createDefaultServices(catalog: CatalogRelease): AppServices {
  return {
    catalog,
    sessions: new IndexedDbSessionRepository(),
    preferences: new LocalStoragePreferencesRepository(),
    now: () => new Date(),
    newId: () => crypto.randomUUID(),
  };
}

interface ServicesValue extends AppServices {
  searchIndex: SearchEntry[];
}

const ServicesContext = createContext<ServicesValue | null>(null);

export function ServicesProvider({
  services,
  children,
}: {
  services: AppServices;
  children: ReactNode;
}) {
  const value = useMemo<ServicesValue>(
    () => ({
      ...services,
      searchIndex: buildSearchIndex(services.catalog, loadE14Content(services.catalog)),
    }),
    [services],
  );
  return <ServicesContext value={value}>{children}</ServicesContext>;
}

export function useServices(): ServicesValue {
  const value = useContext(ServicesContext);
  if (!value) throw new Error('useServices deve ser usado dentro de ServicesProvider');
  return value;
}
