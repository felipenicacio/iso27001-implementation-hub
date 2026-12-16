import type { CatalogRelease } from '../domain/catalog/schema.ts';
import { STORAGE_SCHEMA_VERSION } from '../domain/session/schema.ts';
import type { JourneySession } from '../domain/session/schema.ts';

export interface SessionDeps {
  now: () => Date;
  newId: () => string;
}

/** Cria uma sessão local. Não gera progresso: criar a sessão não conclui nada (MD-CA04). */
export function createSession(catalog: CatalogRelease, deps: SessionDeps): JourneySession {
  const at = deps.now().toISOString();
  return {
    id: deps.newId(),
    scope: catalog.scope,
    schemaVersion: STORAGE_SCHEMA_VERSION,
    catalogVersion: catalog.catalogVersion,
    methodologyVersion: catalog.methodologyVersion,
    rulesVersion: catalog.rulesVersion,
    startedAt: at,
    updatedAt: at,
  };
}
