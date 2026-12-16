import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { StorageError } from '../application/ports.ts';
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

export type MutationError = { kind: 'conflict' | 'storage'; message: string };

interface SessionValue {
  state: SessionState;
  /** Verdadeiro quando outra aba/janela alterou os dados locais desde a última leitura. */
  conflict: boolean;
  startJourney: () => Promise<Result<JourneySession, string>>;
  /**
   * Aplica uma mudança à sessão (criando-a se necessário) com gravação atômica e controle de
   * revisão. Execuções são serializadas; nada é confirmado antes da persistência.
   */
  mutate: (
    change: (session: JourneySession) => JourneySession | null,
  ) => Promise<Result<JourneySession, MutationError>>;
  /** Substitui integralmente a sessão (restauração de backup) ou a remove (reinício). */
  replaceSession: (
    session: JourneySession | null,
  ) => Promise<Result<JourneySession | null, MutationError>>;
  /** Relê os dados locais descartando o estado em memória. */
  reload: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

const revisionOf = (session: JourneySession | null): number | null =>
  session === null ? null : (session.revision ?? 0);

export function SessionProvider({ children }: { children: ReactNode }) {
  const services = useServices();
  const [state, setState] = useState<SessionState>({ status: 'loading' });
  const [conflict, setConflictState] = useState(false);
  const conflictRef = useRef(false);
  const setConflict = useCallback((value: boolean) => {
    conflictRef.current = value;
    setConflictState(value);
  }, []);
  const current = useRef<JourneySession | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const load = useCallback(async () => {
    try {
      const session = await services.sessions.load();
      current.current = session;
      setConflict(false);
      setState({ status: 'ready', session });
    } catch (error) {
      setState({ status: 'error', message: describeStorageError(error) });
    }
  }, [services.sessions, setConflict]);

  useEffect(() => {
    let cancelled = false;
    services.sessions
      .load()
      .then((session) => {
        if (cancelled) return;
        current.current = session;
        setState({ status: 'ready', session });
      })
      .catch((error: unknown) => {
        if (!cancelled) setState({ status: 'error', message: describeStorageError(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [services.sessions]);

  // Ao voltar o foco para esta aba, verifica se outra aba gravou algo mais novo.
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'hidden') return;
      services.sessions
        .load()
        .then((stored) => {
          if (revisionOf(stored) !== revisionOf(current.current)) setConflict(true);
        })
        .catch(() => undefined);
    };
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, [services.sessions, setConflict]);

  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = queue.current.then(task, task);
    queue.current = run.catch(() => undefined);
    return run;
  }, []);

  const persist = useCallback(
    async (next: JourneySession | null): Promise<Result<JourneySession | null, MutationError>> => {
      const expected = revisionOf(current.current);
      try {
        await services.sessions.replace(next, { expectedRevision: expected });
      } catch (error) {
        const kind =
          error instanceof StorageError && error.code === 'conflict' ? 'conflict' : 'storage';
        if (kind === 'conflict') setConflict(true);
        return err({ kind, message: describeStorageError(error) });
      }
      current.current = next;
      setState({ status: 'ready', session: next });
      return ok(next);
    },
    [services.sessions, setConflict],
  );

  const startJourney = useCallback(async (): Promise<Result<JourneySession, string>> => {
    const session = createSession(services.catalog, { now: services.now, newId: services.newId });
    const result = await enqueue(() => persist({ ...session, revision: 1 }));
    if (!result.ok) return err(result.error.message);
    return ok(result.value as JourneySession);
  }, [services, enqueue, persist]);

  const mutate = useCallback(
    (change: (session: JourneySession) => JourneySession | null) =>
      enqueue(async (): Promise<Result<JourneySession, MutationError>> => {
        if (conflictRef.current) {
          return err({
            kind: 'conflict',
            message: describeStorageError(new StorageError('conflict', 'conflito')),
          });
        }
        const base =
          current.current ??
          createSession(services.catalog, { now: services.now, newId: services.newId });
        const changed = change(base);
        if (changed === null) return ok(base);
        const next: JourneySession = {
          ...changed,
          revision: (base.revision ?? 0) + 1,
          updatedAt: services.now().toISOString(),
        };
        const result = await persist(next);
        return result.ok ? ok(result.value as JourneySession) : result;
      }),
    [services, enqueue, persist],
  );

  const replaceSession = useCallback(
    (session: JourneySession | null) =>
      enqueue(async () => {
        const next = session
          ? { ...session, revision: (current.current?.revision ?? 0) + 1 }
          : null;
        return persist(next);
      }),
    [enqueue, persist],
  );

  const value = useMemo<SessionValue>(
    () => ({ state, conflict, startJourney, mutate, replaceSession, reload: load }),
    [state, conflict, startJourney, mutate, replaceSession, load],
  );
  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession deve ser usado dentro de SessionProvider');
  return value;
}
