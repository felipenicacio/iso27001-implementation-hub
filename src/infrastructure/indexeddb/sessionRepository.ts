import { openDB } from 'idb';
import type { DBSchema, IDBPDatabase } from 'idb';
import { StorageError } from '../../application/ports.ts';
import type { ReplaceOptions, SessionRepository } from '../../application/ports.ts';
import { JourneySessionSchema } from '../../domain/session/schema.ts';
import type { JourneySession } from '../../domain/session/schema.ts';

// Namespace exclusivo do Hub. Namespace evita colisões acidentais, mas não é fronteira de
// confidencialidade: projetos sob o mesmo host de GitHub Pages compartilham a origem.
export const DB_NAME = 'iso27001-hub';
export const DB_VERSION = 1;
const STORE = 'session';
const KEY = 'current';

interface HubDB extends DBSchema {
  session: { key: string; value: unknown };
}

function toStorageError(error: unknown): StorageError {
  if (error instanceof StorageError) return error;
  if (error instanceof DOMException && error.name === 'QuotaExceededError') {
    return new StorageError('quota', 'Sem espaço de armazenamento disponível neste navegador.', {
      cause: error,
    });
  }
  return new StorageError('unknown', 'Falha ao acessar o armazenamento local do navegador.', {
    cause: error,
  });
}

export class IndexedDbSessionRepository implements SessionRepository {
  private dbPromise: Promise<IDBPDatabase<HubDB>> | null = null;

  private open(): Promise<IDBPDatabase<HubDB>> {
    if (typeof indexedDB === 'undefined') {
      return Promise.reject(
        new StorageError('unavailable', 'O armazenamento local (IndexedDB) não está disponível.'),
      );
    }
    this.dbPromise ??= openDB<HubDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        db.createObjectStore(STORE);
      },
    });
    // Falha de abertura não deve ficar em cache.
    this.dbPromise.catch(() => {
      this.dbPromise = null;
    });
    return this.dbPromise;
  }

  async load(): Promise<JourneySession | null> {
    try {
      const db = await this.open();
      const raw = await db.get(STORE, KEY);
      if (raw === undefined) return null;
      const parsed = JourneySessionSchema.safeParse(raw);
      if (!parsed.success) {
        // Dado corrompido é reportado, nunca apagado nem "consertado" silenciosamente.
        throw new StorageError(
          'corrupted',
          'Os dados locais salvos estão inválidos ou corrompidos.',
        );
      }
      return parsed.data;
    } catch (error) {
      throw toStorageError(error);
    }
  }

  async replace(session: JourneySession | null, options?: ReplaceOptions): Promise<void> {
    try {
      const db = await this.open();
      const tx = db.transaction(STORE, 'readwrite');
      if (options && options.expectedRevision !== undefined) {
        // Leitura e escrita na mesma transação: sem janela para outra aba gravar no meio.
        const current = (await tx.store.get(KEY)) as { revision?: number } | undefined;
        const storedRevision = current === undefined ? null : (current.revision ?? 0);
        if (storedRevision !== options.expectedRevision) {
          tx.abort();
          await tx.done.catch(() => undefined);
          throw new StorageError(
            'conflict',
            'Os dados locais foram alterados em outra aba ou janela.',
          );
        }
      }
      if (session === null) {
        await tx.store.delete(KEY);
      } else {
        await tx.store.put(JourneySessionSchema.parse(session), KEY);
      }
      await tx.done;
    } catch (error) {
      throw toStorageError(error);
    }
  }
}
