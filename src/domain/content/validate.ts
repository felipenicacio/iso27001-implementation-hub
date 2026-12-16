import { E14ContentSchema } from './schema.ts';
import type { E14Content } from './schema.ts';
import type { CatalogRelease } from '../catalog/schema.ts';
import { err, ok } from '../../shared/result.ts';
import type { Result } from '../../shared/result.ts';

/** IDs de conteúdo publicáveis no recorte, usados para validar as relações do catálogo. */
export function contentIds(content: E14Content): Set<string> {
  return new Set([
    content.lesson.id,
    ...content.explorer.map((e) => e.id),
    content.lab.id,
    content.library.id,
    content.audit.id,
  ]);
}

/** Integridade referencial do conteúdo e das relações do catálogo (M2-02, MD-CA01, MD-CA02). */
export function checkContentIntegrity(content: E14Content, catalog: CatalogRelease): string[] {
  const issues: string[] = [];
  const dup = (ids: string[], label: string) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) issues.push(`${label} duplicado: ${id}`);
      seen.add(id);
    }
  };
  dup(
    content.explorer.map((e) => e.id),
    'ID de ficha',
  );
  dup(
    content.explorer.map((e) => e.slug),
    'Slug de ficha',
  );
  dup(
    content.evidences.map((e) => e.id),
    'ID de evidência',
  );
  dup(
    content.fragments.map((f) => f.id),
    'ID de fragmento',
  );
  dup(
    content.lesson.sections.map((s) => s.id),
    'ID de seção',
  );

  const known = contentIds(content);
  const explorerIds = new Set(content.explorer.map((e) => e.id));
  for (const entry of content.explorer) {
    for (const rel of entry.related) {
      if (!explorerIds.has(rel))
        issues.push(`Ficha ${entry.id} relaciona ficha inexistente: ${rel}`);
    }
  }
  for (const fragment of content.fragments) {
    if (fragment.originKind === 'annex_a') {
      if (!fragment.normativeItemId) {
        issues.push(`Fragmento ${fragment.id} do Anexo A sem referência normativa`);
      } else if (!content.explorer.some((e) => e.normativeRef === fragment.normativeItemId)) {
        issues.push(`Fragmento ${fragment.id} referencia ficha inexistente`);
      }
    } else if (fragment.normativeItemId) {
      issues.push(`Fragmento ${fragment.id} adicional não pode ter referência do Anexo A`);
    }
  }
  const fragmentIds = new Set(content.fragments.map((f) => f.id));
  for (const ev of content.evidences) {
    if (ev.fragmentId && !fragmentIds.has(ev.fragmentId)) {
      issues.push(`Evidência ${ev.id} referencia fragmento inexistente: ${ev.fragmentId}`);
    }
  }
  const required = content.fragments.filter((f) => !f.optional).map((f) => f.id);
  if (required.join(',') !== 'EX14-01,EX14-02') {
    issues.push('Os fragmentos obrigatórios devem ser EX14-01 e EX14-02');
  }

  const contentKinds = new Set(['content', 'normative', 'activity', 'resource', 'audit_guide']);
  for (const rel of catalog.relations) {
    for (const [kind, id] of [
      [rel.fromKind, rel.fromId],
      [rel.toKind, rel.toId],
    ] as const) {
      if (contentKinds.has(kind) && !known.has(id)) {
        issues.push(`Relação referencia conteúdo inexistente: ${id}`);
      }
    }
  }
  const e14 = catalog.steps.find((s) => s.id === 'E14');
  if (!e14 || e14.availability !== 'available') issues.push('Etapa E14 deve estar disponível');
  for (const id of known) {
    const linked = catalog.relations.some(
      (r) => (r.toId === id || r.fromId === id) && (r.fromId === 'E14' || r.toId === 'E14'),
    );
    if (!linked) issues.push(`Conteúdo sem relação com a etapa E14: ${id}`);
  }
  return issues;
}

export function parseE14Content(
  input: unknown,
  catalog: CatalogRelease,
): Result<E14Content, string[]> {
  const parsed = E14ContentSchema.safeParse(input);
  if (!parsed.success) {
    return err(parsed.error.issues.map((i) => `${i.path.join('.') || '(raiz)'}: ${i.message}`));
  }
  const issues = checkContentIntegrity(parsed.data, catalog);
  return issues.length > 0 ? err(issues) : ok(parsed.data);
}
