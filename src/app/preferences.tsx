import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Preferences, Theme } from '../domain/session/schema.ts';
import { describeStorageError } from '../shared/storageMessages.ts';
import { applyTheme, systemTheme } from '../shared/theme.ts';
import { useServices } from './services.tsx';

interface PreferencesValue {
  theme: Theme;
  sidebarCollapsed: boolean;
  saveError: string | null;
  setTheme: (theme: Theme) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  /** Relê as preferências armazenadas (após restaurar um backup). */
  refresh: () => void;
}

const PreferencesContext = createContext<PreferencesValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const services = useServices();
  const [stored, setStored] = useState<Preferences>(() => services.preferences.load());
  const [fallbackTheme] = useState<Theme>(() => systemTheme());
  const [saveError, setSaveError] = useState<string | null>(null);

  const theme = stored.theme ?? fallbackTheme;
  const sidebarCollapsed = stored.sidebarCollapsed ?? false;

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const value = useMemo<PreferencesValue>(() => {
    const update = (patch: Preferences) => {
      const next = { ...stored, ...patch };
      setStored(next);
      try {
        services.preferences.save(next);
        setSaveError(null);
      } catch (error) {
        // A preferência vale nesta sessão da página, mas o usuário é informado da falha de gravação.
        setSaveError(describeStorageError(error));
      }
    };
    return {
      theme,
      sidebarCollapsed,
      saveError,
      setTheme: (t) => update({ theme: t }),
      setSidebarCollapsed: (collapsed) => update({ sidebarCollapsed: collapsed }),
      refresh: () => setStored(services.preferences.load()),
    };
  }, [stored, theme, sidebarCollapsed, saveError, services.preferences]);

  return <PreferencesContext value={value}>{children}</PreferencesContext>;
}

export function usePreferences(): PreferencesValue {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error('usePreferences deve ser usado dentro de PreferencesProvider');
  return value;
}
