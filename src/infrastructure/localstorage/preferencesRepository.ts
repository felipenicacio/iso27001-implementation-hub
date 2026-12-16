import { StorageError } from '../../application/ports.ts';
import type { PreferencesRepository } from '../../application/ports.ts';
import { PreferencesSchema } from '../../domain/session/schema.ts';
import type { Preferences } from '../../domain/session/schema.ts';

export const PREFERENCES_KEY = 'iso27001-hub:preferences';

/** Preferências pequenas e não sensíveis. Nunca lança em leitura. */
export class LocalStoragePreferencesRepository implements PreferencesRepository {
  load(): Preferences {
    try {
      const raw = window.localStorage.getItem(PREFERENCES_KEY);
      if (raw === null) return {};
      const parsed = PreferencesSchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : {};
    } catch {
      return {};
    }
  }

  save(preferences: Preferences): void {
    try {
      window.localStorage.setItem(
        PREFERENCES_KEY,
        JSON.stringify(PreferencesSchema.parse(preferences)),
      );
    } catch (error) {
      throw new StorageError(
        'unavailable',
        'Não foi possível salvar preferências neste navegador.',
        {
          cause: error,
        },
      );
    }
  }
}
