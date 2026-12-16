import { CatalogReleaseSchema } from './schema.ts';
import type { CatalogRelease } from './schema.ts';
import { err, ok } from '../../shared/result.ts';
import type { Result } from '../../shared/result.ts';

/** Validação referencial do catálogo (MD-01, MD-03, MD-04, MD-05). Retorna lista de problemas. */
export function checkCatalogIntegrity(catalog: CatalogRelease): string[] {
  const issues: string[] = [];

  const duplicates = (ids: string[], label: string) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) issues.push(`${label} duplicado: ${id}`);
      seen.add(id);
    }
  };

  duplicates(
    catalog.phases.map((p) => p.id),
    'ID de fase',
  );
  duplicates(
    catalog.steps.map((s) => s.id),
    'ID de etapa',
  );
  duplicates(
    catalog.sources.map((s) => s.id),
    'ID de fonte',
  );
  duplicates(
    catalog.phases.map((p) => p.gateId),
    'ID de marco',
  );
  duplicates(
    catalog.phases.map((p) => String(p.order)),
    'Ordem de fase',
  );

  const phaseIds = new Set(catalog.phases.map((p) => p.id));
  const stepIds = new Set(catalog.steps.map((s) => s.id));

  const orderPerPhase = new Set<string>();
  for (const step of catalog.steps) {
    if (!phaseIds.has(step.phaseId)) {
      issues.push(`Etapa ${step.id} referencia fase inexistente: ${step.phaseId}`);
    }
    const key = `${step.phaseId}:${step.order}`;
    if (orderPerPhase.has(key))
      issues.push(`Ordem de etapa duplicada na fase ${step.phaseId}: ${step.order}`);
    orderPerPhase.add(key);
  }

  const knownByKind: Record<string, Set<string>> = { phase: phaseIds, step: stepIds };
  const relationKeys = new Set<string>();
  for (const rel of catalog.relations) {
    const key = [rel.fromKind, rel.fromId, rel.toKind, rel.toId, rel.relationKind].join('|');
    if (relationKeys.has(key)) issues.push(`Relação duplicada: ${key}`);
    relationKeys.add(key);
    if (rel.fromKind === rel.toKind && rel.fromId === rel.toId) {
      issues.push(`Auto-relação não permitida: ${rel.fromKind} ${rel.fromId}`);
    }
    for (const [kind, id] of [
      [rel.fromKind, rel.fromId],
      [rel.toKind, rel.toId],
    ] as const) {
      const known = knownByKind[kind];
      if (known && !known.has(id)) issues.push(`Relação referencia ${kind} inexistente: ${id}`);
    }
  }

  for (const dep of catalog.dependencies) {
    if (!stepIds.has(dep.dependentStepId))
      issues.push(`Dependência referencia etapa inexistente: ${dep.dependentStepId}`);
    if (!stepIds.has(dep.prerequisiteStepId))
      issues.push(`Dependência referencia etapa inexistente: ${dep.prerequisiteStepId}`);
    if (dep.dependentStepId === dep.prerequisiteStepId)
      issues.push(`Auto-dependência: ${dep.dependentStepId}`);
  }

  const cycle = findBlockingCycle(catalog);
  if (cycle) issues.push(`Ciclo em dependências impeditivas: ${cycle.join(' -> ')}`);

  return issues;
}

/** MD-04: somente o grafo de dependências bloqueantes deve ser acíclico. */
function findBlockingCycle(catalog: CatalogRelease): string[] | null {
  const edges = new Map<string, string[]>();
  for (const dep of catalog.dependencies) {
    if (dep.kind !== 'blocking_result') continue;
    const list = edges.get(dep.dependentStepId) ?? [];
    list.push(dep.prerequisiteStepId);
    edges.set(dep.dependentStepId, list);
  }

  const state = new Map<string, 'visiting' | 'done'>();
  const stack: string[] = [];

  const visit = (node: string): string[] | null => {
    if (state.get(node) === 'done') return null;
    if (state.get(node) === 'visiting') return [...stack.slice(stack.indexOf(node)), node];
    state.set(node, 'visiting');
    stack.push(node);
    for (const next of edges.get(node) ?? []) {
      const found = visit(next);
      if (found) return found;
    }
    stack.pop();
    state.set(node, 'done');
    return null;
  };

  for (const node of edges.keys()) {
    const found = visit(node);
    if (found) return found;
  }
  return null;
}

/** Valida estrutura (Zod) e integridade referencial. Conteúdo é dado não confiável. */
export function parseCatalog(input: unknown): Result<CatalogRelease, string[]> {
  const parsed = CatalogReleaseSchema.safeParse(input);
  if (!parsed.success) {
    return err(parsed.error.issues.map((i) => `${i.path.join('.') || '(raiz)'}: ${i.message}`));
  }
  const issues = checkCatalogIntegrity(parsed.data);
  return issues.length > 0 ? err(issues) : ok(parsed.data);
}
