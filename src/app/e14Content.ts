import contentJson from '../../content/e14/content.json';
import type { CatalogRelease } from '../domain/catalog/schema.ts';
import { parseE14Content } from '../domain/content/validate.ts';
import type { E14Content } from '../domain/content/schema.ts';

const cache = new WeakMap<CatalogRelease, E14Content>();

/** Carrega e valida o conteúdo autoral do E14 contra o catálogo; falha explícita se inválido. */
export function loadE14Content(catalog: CatalogRelease): E14Content {
  const cached = cache.get(catalog);
  if (cached) return cached;
  const parsed = parseE14Content(contentJson, catalog);
  if (!parsed.ok) throw new Error(`Conteúdo E14 inválido: ${parsed.error.join('; ')}`);
  cache.set(catalog, parsed.value);
  return parsed.value;
}
