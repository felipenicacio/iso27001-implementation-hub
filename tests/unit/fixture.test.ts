import { describe, expect, it } from 'vitest';
import fixture from '../e2e/fixtures/completed-session.json';
import {
  checkBackupCompatibility,
  parseBackup,
  serializeBackup,
  buildBackup,
} from '../../src/application/backup.ts';
import { JourneySessionSchema } from '../../src/domain/session/schema.ts';
import { evaluateExercise } from '../../src/domain/e14/rules.ts';
import { ref } from './e14.helpers.ts';
import { loadCatalog } from './helpers.tsx';

/**
 * A sessão fictícia usada pelos e2e e pelas capturas visuais precisa continuar válida e concluída
 * a cada mudança de regras. Foi gerada com o caminho feliz de `readyState` + `complete`.
 */
describe('fixture de sessão E14 concluída (somente dados fictícios)', () => {
  it('atende o schema, a integridade, o backup e o critério de conclusão', () => {
    const session = JourneySessionSchema.parse(fixture);
    expect(session.e14).toBeDefined();
    const evaluation = evaluateExercise(session.e14!, ref);
    expect(evaluation.status).toBe('completed');
    expect(evaluation.progress).toEqual({ done: 1, total: 1 });
    const envelope = buildBackup({
      catalog: loadCatalog(),
      session,
      preferences: {},
      now: new Date('2026-12-16T12:00:00Z'),
    });
    const parsed = parseBackup(serializeBackup(envelope));
    expect(parsed.ok && checkBackupCompatibility(parsed.value, loadCatalog(), ref).ok).toBe(true);
  });
});
