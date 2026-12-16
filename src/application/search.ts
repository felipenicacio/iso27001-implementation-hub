import type { CatalogRelease } from '../domain/catalog/schema.ts';
import { normalizeText } from '../shared/text.ts';

export type EnvironmentId =
  'jornada' | 'academia' | 'explorador' | 'laboratorio' | 'auditoria' | 'biblioteca';

export interface SearchEntry {
  id: string;
  title: string;
  environment: EnvironmentId;
  kindLabel: string;
  href: string;
  haystack: string;
}

export interface SearchResult {
  id: string;
  title: string;
  environment: EnvironmentId;
  kindLabel: string;
  href: string;
}

/**
 * Índice local determinístico, derivado do catálogo (reconstruível, sem serviço externo).
 * Indexa apenas itens efetivamente navegáveis: fases têm rota real; etapas só quando disponíveis.
 */
export function buildSearchIndex(catalog: CatalogRelease): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const phase of catalog.phases) {
    entries.push({
      id: phase.id,
      title: phase.title,
      environment: 'jornada',
      kindLabel: 'Fase da jornada',
      href: `/jornada/fases/${String(phase.order).padStart(2, '0')}`,
      haystack: normalizeText(`${phase.id} ${phase.title} ${phase.gateId}`),
    });
  }
  for (const step of catalog.steps) {
    if (step.availability !== 'available') continue;
    entries.push({
      id: step.id,
      title: step.title,
      environment: 'jornada',
      kindLabel: 'Etapa da jornada',
      href: `/jornada/etapas/${step.id}`,
      haystack: normalizeText(`${step.id} ${step.title}`),
    });
  }
  return entries;
}

export function searchIndex(
  index: SearchEntry[],
  query: string,
  environment?: EnvironmentId,
): SearchResult[] {
  const tokens = normalizeText(query).split(' ').filter(Boolean);
  if (tokens.length === 0) return [];
  return index
    .filter((entry) => (environment ? entry.environment === environment : true))
    .filter((entry) => tokens.every((token) => entry.haystack.includes(token)))
    .map(({ id, title, environment: env, kindLabel, href }) => ({
      id,
      title,
      environment: env,
      kindLabel,
      href,
    }));
}
