import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { createSession } from '../application/startJourney.ts';
import type { JourneySession } from '../domain/session/schema.ts';
import { describeStorageError } from '../shared/storageMessages.ts';
import { err, ok } from '../shared/result.ts';
import type { Result } from '../shared/result.ts';
import { useServices } from './services.tsx';

type SessionState =
  | { status: 'loading' }
  | { status: 'ready'; session: JourneySession | null }
  | { status: 'error'; message: string };

interface SessionValue {
  state: SessionState;
  startJourney: () => Promise<Result<JourneySession, string>>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const services = useServices();
  const [state, setState] = useState<SessionState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    services.sessions
      .load()
      .then((session) => {
        if (!cancelled) setState({ status: 'ready', session });
      })
      .catch((error: unknown) => {
        if (!cancelled) setState({ status: 'error', message: describeStorageError(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [services.sessions]);

  const startJourney = useCallback(async (): Promise<Result<JourneySession, string>> => {
    const session = createSession(services.catalog, { now: services.now, newId: services.newId });
    try {
      await services.sessions.replace(session);
    } catch (error) {
      // Nenhuma confirmação de sucesso sem persistência efetiva.
      return err(describeStorageError(error));
    }
    setState({ status: 'ready', session });
    return ok(session);
  }, [services]);

  const value = useMemo(() => ({ state, startJourney }), [state, startJourney]);
  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession deve ser usado dentro de SessionProvider');
  return value;
}
