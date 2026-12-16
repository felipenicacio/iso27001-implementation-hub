import type { JourneySession, Preferences } from '../domain/session/schema.ts';

export type StorageErrorCode = 'unavailable' | 'quota' | 'corrupted' | 'unknown';

/** Erro de persistência local com código acionável. */
export class StorageError extends Error {
  readonly code: StorageErrorCode;
  constructor(code: StorageErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'StorageError';
    this.code = code;
  }
}

/** Porta de persistência da sessão local. Adaptadores: IndexedDB (V1) e memória (testes). */
export interface SessionRepository {
  load(): Promise<JourneySession | null>;
  /** Substitui a sessão atual em uma única operação; null remove. Falha preserva o estado anterior. */
  replace(session: JourneySession | null): Promise<void>;
}

/** Porta de preferências pequenas (localStorage na V1). */
export interface PreferencesRepository {
  /** Nunca lança: retorna preferências vazias se ausentes, inválidas ou indisponíveis. */
  load(): Preferences;
  save(preferences: Preferences): void;
}
