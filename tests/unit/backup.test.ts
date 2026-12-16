import { describe, expect, it } from 'vitest';
import {
  MAX_BACKUP_BYTES,
  buildBackup,
  checkBackupCompatibility,
  parseBackup,
  restoreBackup,
  serializeBackup,
} from '../../src/application/backup.ts';
import {
  MemoryPreferencesRepository,
  MemorySessionRepository,
  loadCatalog,
  sampleSession,
} from './helpers.tsx';

const now = new Date('2026-12-16T15:00:00.000Z');

function validBackup() {
  return buildBackup({
    catalog: loadCatalog(),
    session: sampleSession(),
    preferences: { theme: 'dark' },
    now,
  });
}

describe('backup versionado', () => {
  it('faz ida e volta sem perda (exportar e importar)', () => {
    const text = serializeBackup(validBackup());
    const parsed = parseBackup(text);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.value.session?.id).toBe(sampleSession().id);
      expect(parsed.value.preferences.theme).toBe('dark');
    }
  });

  it('aceita backup sem sessão', () => {
    const env = buildBackup({ catalog: loadCatalog(), session: null, preferences: {}, now });
    expect(parseBackup(serializeBackup(env)).ok).toBe(true);
  });

  it('rejeita arquivo acima do limite antes de interpretar', () => {
    const result = parseBackup(' '.repeat(MAX_BACKUP_BYTES + 1));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('too_large');
  });

  it('rejeita JSON inválido', () => {
    const result = parseBackup('{não é json');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('invalid_json');
  });

  it('rejeita versão de schema incompatível', () => {
    const result = parseBackup(JSON.stringify({ ...validBackup(), schemaVersion: 2 }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('unsupported_version');
  });

  it('rejeita campos desconhecidos, tipos errados e enums fora do contrato (MD-10)', () => {
    const base = validBackup();
    const cases = [
      { ...base, extra: 'x' },
      { ...base, exportedAt: 'ontem' },
      { ...base, preferences: { theme: 'sepia' } },
      { ...base, session: { ...sampleSession(), id: 'nao-e-uuid' } },
      { ...base, session: { ...sampleSession(), extra: 1 } },
    ];
    for (const c of cases) {
      const result = parseBackup(JSON.stringify(c));
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('invalid_schema');
    }
  });

  it('rejeita sessão inconsistente com o próprio envelope', () => {
    const base = validBackup();
    const result = parseBackup(
      JSON.stringify({ ...base, session: { ...sampleSession(), scope: 'full-v1' } }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('inconsistent');
  });

  it('não importa backup de outro escopo (MD-12, MD-CA14)', () => {
    const catalog = { ...loadCatalog(), scope: 'full-v1' as const };
    const result = checkBackupCompatibility(validBackup(), catalog);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('scope_mismatch');
  });
});

describe('restauração', () => {
  it('substitui sessão e preferências após validação', async () => {
    const sessions = new MemorySessionRepository(null);
    const preferences = new MemoryPreferencesRepository({ theme: 'light' });
    await restoreBackup(validBackup(), { sessions, preferences });
    expect(sessions.session?.id).toBe(sampleSession().id);
    expect(preferences.value).toEqual({ theme: 'dark' });
  });

  it('preserva o estado anterior se a gravação da sessão falhar (MD-CA13)', async () => {
    const previous = sampleSession({ id: '22222222-2222-4222-8222-222222222222' });
    const sessions = new MemorySessionRepository(previous);
    sessions.failReplace = new (await import('../../src/application/ports.ts')).StorageError(
      'quota',
      'sem espaço',
    );
    const preferences = new MemoryPreferencesRepository({ theme: 'light' });
    await expect(restoreBackup(validBackup(), { sessions, preferences })).rejects.toThrow();
    expect(sessions.session?.id).toBe(previous.id);
    expect(preferences.value).toEqual({ theme: 'light' });
  });

  it('desfaz a sessão se as preferências não puderem ser gravadas', async () => {
    const previous = sampleSession({ id: '22222222-2222-4222-8222-222222222222' });
    const sessions = new MemorySessionRepository(previous);
    const preferences = new MemoryPreferencesRepository({ theme: 'light' });
    preferences.failSave = true;
    await expect(restoreBackup(validBackup(), { sessions, preferences })).rejects.toThrow();
    expect(sessions.session?.id).toBe(previous.id);
  });
});
