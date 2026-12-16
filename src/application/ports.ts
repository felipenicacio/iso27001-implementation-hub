import type { JourneySession, Preferences } from '../domain/session/schema.ts';

export type StorageErrorCode = 'unavailable' | 'quota' | 'corrupted' | 'conflict' | 'unknown';

/** Erro de persistência local com código acionável. */
export class StorageError extends Error {
  readonly code: StorageErrorCode;
  constructor(code: StorageErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'StorageError';
    this.code = code;
  }
}

export interface ReplaceOptions {
  expectedRevision?: number | null;
}

/** Porta de persistência da sessão local. Adaptadores: IndexedDB (V1) e memória (testes). */
export interface SessionRepository {
  load(): Promise<JourneySession | null>;
  /**
   * Substitui a sessão atual em uma única operação; null remove. Falha preserva o estado anterior.
   * Com `expectedRevision`, a gravação só ocorre se a revisão armazenada for a esperada
   * (null = nenhuma sessão armazenada); caso contrário lança StorageError('conflict').
   */
  replace(session: JourneySession | null, options?: ReplaceOptions): Promise<void>;
}

/** Porta de preferências pequenas (localStorage na V1). */
export interface PreferencesRepository {
  /** Nunca lança: retorna preferências vazias se ausentes, inválidas ou indisponíveis. */
  load(): Preferences;
  save(preferences: Preferences): void;
}
