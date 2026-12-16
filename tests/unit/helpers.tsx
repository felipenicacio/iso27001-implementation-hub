import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render } from '@testing-library/react';
import { AppProviders } from '../../src/app/AppProviders.tsx';
import { AppRoutes } from '../../src/app/AppRoutes.tsx';
import type { AppServices } from '../../src/app/services.tsx';
import { StorageError } from '../../src/application/ports.ts';
import type {
  PreferencesRepository,
  ReplaceOptions,
  SessionRepository,
} from '../../src/application/ports.ts';
import { parseCatalog } from '../../src/domain/catalog/validate.ts';
import type { CatalogRelease } from '../../src/domain/catalog/schema.ts';
import type { JourneySession, Preferences } from '../../src/domain/session/schema.ts';
import catalogJson from '../../content/metadata/catalog.json';

export function loadCatalog(): CatalogRelease {
  const result = parseCatalog(catalogJson);
  if (!result.ok) throw new Error(`Catálogo de teste inválido: ${result.error.join('; ')}`);
  return result.value;
}

export class MemorySessionRepository implements SessionRepository {
  session: JourneySession | null;
  failLoad: StorageError | null = null;
  failReplace: StorageError | null = null;
  constructor(session: JourneySession | null = null) {
    this.session = session;
  }
  load(): Promise<JourneySession | null> {
    if (this.failLoad) return Promise.reject(this.failLoad);
    return Promise.resolve(this.session);
  }
  replace(session: JourneySession | null, options?: ReplaceOptions): Promise<void> {
    if (this.failReplace) return Promise.reject(this.failReplace);
    if (options && options.expectedRevision !== undefined) {
      const stored = this.session === null ? null : (this.session.revision ?? 0);
      if (stored !== options.expectedRevision) {
        return Promise.reject(new StorageError('conflict', 'conflito simulado'));
      }
    }
    this.session = session;
    return Promise.resolve();
  }
}

export class MemoryPreferencesRepository implements PreferencesRepository {
  value: Preferences;
  failSave = false;
  constructor(value: Preferences = {}) {
    this.value = value;
  }
  load(): Preferences {
    return this.value;
  }
  save(preferences: Preferences): void {
    if (this.failSave) throw new StorageError('unavailable', 'falha simulada');
    this.value = preferences;
  }
}

export function makeServices(overrides: Partial<AppServices> = {}): AppServices {
  let counter = 0;
  return {
    catalog: loadCatalog(),
    sessions: new MemorySessionRepository(),
    preferences: new MemoryPreferencesRepository(),
    now: () => new Date('2026-12-16T12:00:00.000Z'),
    newId: () => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`,
    ...overrides,
  };
}

export function renderApp(route = '/', services: AppServices = makeServices()) {
  const ui: ReactNode = (
    <MemoryRouter initialEntries={[route]}>
      <AppProviders services={services}>
        <AppRoutes />
      </AppProviders>
    </MemoryRouter>
  );
  return { services, ...render(ui) };
}

export function sampleSession(overrides: Partial<JourneySession> = {}): JourneySession {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    scope: 'prototype-e14',
    schemaVersion: 1,
    catalogVersion: '0.1.0-m1',
    methodologyVersion: '0.1',
    rulesVersion: '0.1',
    startedAt: '2026-12-16T12:00:00.000Z',
    updatedAt: '2026-12-16T12:00:00.000Z',
    ...overrides,
  };
}
