import { describe, expect, it } from 'vitest';
import { parseCatalog } from '../../src/domain/catalog/validate.ts';
import { loadCatalog } from './helpers.tsx';

const clone = () => structuredClone(loadCatalog());

describe('catálogo editorial', () => {
  it('aceita o catálogo real versionado', () => {
    const catalog = loadCatalog();
    expect(catalog.phases).toHaveLength(6);
    expect(catalog.scope).toBe('prototype-e14');
  });

  it('rejeita ID de fase duplicado (MD-CA01)', () => {
    const c = clone();
    const [first] = c.phases;
    if (!first) throw new Error('catálogo sem fases');
    c.phases.push({ ...first, order: 7, gateId: 'G6' });
    const result = parseCatalog(c);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.join(' ')).toContain('ID de fase duplicado: F1');
  });

  it('rejeita ID de etapa duplicado', () => {
    const c = clone();
    const [first] = c.steps;
    if (!first) throw new Error('catálogo sem etapas');
    c.steps.push({ ...first, order: 9 });
    const result = parseCatalog(c);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.join(' ')).toContain('ID de etapa duplicado: E14');
  });

  it('rejeita etapa com fase inexistente', () => {
    const c = clone();
    const [first] = c.steps;
    if (!first) throw new Error('catálogo sem etapas');
    first.phaseId = 'F6';
    c.phases = c.phases.filter((p) => p.id !== 'F6');
    const result = parseCatalog(c);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.join(' ')).toContain('fase inexistente');
  });

  it('rejeita ordem de etapa duplicada na mesma fase', () => {
    const c = clone();
    c.steps.push({
      id: 'E13',
      phaseId: 'F3',
      order: 3,
      title: 'Outra etapa',
      availability: 'planned',
    });
    const result = parseCatalog(c);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.join(' ')).toContain('Ordem de etapa duplicada');
  });

  it('rejeita relação para destino inexistente (MD-CA02) e auto-relação', () => {
    const c = clone();
    c.relations.push({
      fromKind: 'step',
      fromId: 'E14',
      toKind: 'step',
      toId: 'E20',
      relationKind: 'orienta',
      relationRole: 'contextual',
    });
    c.relations.push({
      fromKind: 'step',
      fromId: 'E14',
      toKind: 'step',
      toId: 'E14',
      relationKind: 'orienta',
      relationRole: 'contextual',
    });
    const result = parseCatalog(c);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const text = result.error.join(' ');
      expect(text).toContain('step inexistente: E20');
      expect(text).toContain('Auto-relação');
    }
  });

  it('rejeita ciclo em dependências impeditivas (MD-CA03)', () => {
    const c = clone();
    c.steps.push({
      id: 'E13',
      phaseId: 'F3',
      order: 2,
      title: 'Etapa auxiliar',
      availability: 'planned',
    });
    c.dependencies.push(
      { dependentStepId: 'E14', prerequisiteStepId: 'E13', kind: 'blocking_result', reason: 'a' },
      { dependentStepId: 'E13', prerequisiteStepId: 'E14', kind: 'blocking_result', reason: 'b' },
    );
    const result = parseCatalog(c);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.join(' ')).toContain('Ciclo em dependências impeditivas');
  });

  it('aceita dependências orientadoras mútuas (não exigem aciclicidade)', () => {
    const c = clone();
    c.steps.push({
      id: 'E13',
      phaseId: 'F3',
      order: 2,
      title: 'Etapa auxiliar',
      availability: 'planned',
    });
    c.dependencies.push(
      { dependentStepId: 'E14', prerequisiteStepId: 'E13', kind: 'advisory', reason: 'a' },
      { dependentStepId: 'E13', prerequisiteStepId: 'E14', kind: 'advisory', reason: 'b' },
    );
    expect(parseCatalog(c).ok).toBe(true);
  });

  it('rejeita campos desconhecidos e IDs fora do formato', () => {
    const withExtra = { ...clone(), extra: true };
    expect(parseCatalog(withExtra).ok).toBe(false);

    const badId = clone();
    const [step] = badId.steps;
    if (!step) throw new Error('catálogo sem etapas');
    step.id = 'E99';
    expect(parseCatalog(badId).ok).toBe(false);
  });

  it('rejeita entrada que não é objeto', () => {
    expect(parseCatalog(null).ok).toBe(false);
    expect(parseCatalog('texto').ok).toBe(false);
  });
});
