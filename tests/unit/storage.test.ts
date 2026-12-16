import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openDB } from 'idb';
import { IDBFactory } from 'fake-indexeddb';
import { StorageError } from '../../src/application/ports.ts';
import {
  DB_NAME,
  DB_VERSION,
  IndexedDbSessionRepository,
} from '../../src/infrastructure/indexeddb/sessionRepository.ts';
import {
  LocalStoragePreferencesRepository,
  PREFERENCES_KEY,
} from '../../src/infrastructure/localstorage/preferencesRepository.ts';
import { sampleSession } from './helpers.tsx';

beforeEach(() => {
  // Fábrica nova por teste: isolamento total, sem depender de deleteDatabase.
  vi.stubGlobal('indexedDB', new IDBFactory());
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('IndexedDbSessionRepository', () => {
  it('retorna null quando não há sessão', async () => {
    expect(await new IndexedDbSessionRepository().load()).toBeNull();
  });

  it('grava e relê a sessão, inclusive em uma nova instância (persistência)', async () => {
    const session = sampleSession();
    await new IndexedDbSessionRepository().replace(session);
    expect(await new IndexedDbSessionRepository().load()).toEqual(session);
  });

  it('remove a sessão com replace(null)', async () => {
    const repo = new IndexedDbSessionRepository();
    await repo.replace(sampleSession());
    await repo.replace(null);
    expect(await repo.load()).toBeNull();
  });

  it('substitui por uma única sessão corrente (sem acúmulo)', async () => {
    const repo = new IndexedDbSessionRepository();
    await repo.replace(sampleSession());
    await repo.replace(sampleSession({ id: '33333333-3333-4333-8333-333333333333' }));
    const db = await openDB(DB_NAME, DB_VERSION);
    expect(await db.count('session')).toBe(1);
    db.close();
  });

  it('reporta dado corrompido sem apagá-lo', async () => {
    const db = await openDB(DB_NAME, DB_VERSION, {
      upgrade(upgradeDb) {
        upgradeDb.createObjectStore('session');
      },
    });
    await db.put('session', { id: 'x', lixo: true }, 'current');
    db.close();

    const repo = new IndexedDbSessionRepository();
    await expect(repo.load()).rejects.toMatchObject({ code: 'corrupted' });

    const check = await openDB(DB_NAME, DB_VERSION);
    expect(await check.get('session', 'current')).toEqual({ id: 'x', lixo: true });
    check.close();
  });

  it('não grava sessão inválida', async () => {
    const repo = new IndexedDbSessionRepository();
    const invalid = { ...sampleSession(), id: 'nao-uuid' };
    await expect(repo.replace(invalid)).rejects.toBeInstanceOf(StorageError);
    expect(await repo.load()).toBeNull();
  });

  it('informa indisponibilidade quando IndexedDB não existe', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const repo = new IndexedDbSessionRepository();
    await expect(repo.load()).rejects.toMatchObject({ code: 'unavailable' });
    await expect(repo.replace(sampleSession())).rejects.toMatchObject({ code: 'unavailable' });
  });
});

describe('LocalStoragePreferencesRepository', () => {
  it('retorna vazio quando ausente', () => {
    expect(new LocalStoragePreferencesRepository().load()).toEqual({});
  });

  it('grava e relê preferências', () => {
    const repo = new LocalStoragePreferencesRepository();
    repo.save({ theme: 'dark', sidebarCollapsed: true });
    expect(repo.load()).toEqual({ theme: 'dark', sidebarCollapsed: true });
    expect(window.localStorage.getItem(PREFERENCES_KEY)).toContain('dark');
  });

  it('ignora conteúdo inválido sem lançar', () => {
    window.localStorage.setItem(PREFERENCES_KEY, '{"theme":"sepia"}');
    expect(new LocalStoragePreferencesRepository().load()).toEqual({});
    window.localStorage.setItem(PREFERENCES_KEY, 'não é json');
    expect(new LocalStoragePreferencesRepository().load()).toEqual({});
  });

  it('lança StorageError quando o armazenamento recusa a gravação', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });
    expect(() => new LocalStoragePreferencesRepository().save({ theme: 'dark' })).toThrow(
      StorageError,
    );
  });
});
