import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { loadE14Content } from './e14Content.ts';
import type { E14Content } from '../domain/content/schema.ts';
import { emptyE14State } from '../domain/e14/schema.ts';
import type { E14State } from '../domain/e14/schema.ts';
import { evaluateExercise, referenceFrom } from '../domain/e14/rules.ts';
import type { ExerciseEvaluation, Reference, RuleIssue } from '../domain/e14/rules.ts';
import type { CommandDeps, CommandResult } from '../domain/e14/commands.ts';
import { err, ok } from '../shared/result.ts';
import type { Result } from '../shared/result.ts';
import { useServices } from './services.tsx';
import { useSession } from './session.tsx';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface E14Value {
  content: E14Content;
  reference: Reference;
  state: E14State;
  evaluation: ExerciseEvaluation;
  /** Falso enquanto os dados locais ainda estão sendo lidos. */
  ready: boolean;
  saveStatus: SaveStatus;
  /** Última mensagem de falha de gravação (V-E14-14 ou conflito). */
  saveError: string | null;
  /**
   * Executa um comando puro e persiste o resultado. Em erro de regra devolve os problemas e não grava;
   * em erro de armazenamento devolve uma issue V-E14-14 e o estado em memória não é alterado.
   */
  run: (
    command: (state: E14State, deps: CommandDeps) => CommandResult,
  ) => Promise<Result<E14State, RuleIssue[]>>;
}

const E14Context = createContext<E14Value | null>(null);

export function E14Provider({ children }: { children: ReactNode }) {
  const services = useServices();
  const { state: sessionState, mutate } = useSession();
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  const content = useMemo(() => loadE14Content(services.catalog), [services.catalog]);
  const reference = useMemo(() => referenceFrom(content), [content]);

  const state: E14State =
    sessionState.status === 'ready' && sessionState.session?.e14
      ? sessionState.session.e14
      : emptyE14State();
  const ready = sessionState.status === 'ready';
  const evaluation = useMemo(() => evaluateExercise(state, reference), [state, reference]);

  const run = useCallback<E14Value['run']>(
    async (command) => {
      const deps: CommandDeps = { now: services.now, newId: services.newId };
      let issues: RuleIssue[] | null = null;
      let produced: E14State | null = null;
      setSaveStatus('saving');
      const result = await mutate((session) => {
        const outcome = command(session.e14 ?? emptyE14State(), deps);
        if (!outcome.ok) {
          issues = outcome.error;
          return null;
        }
        produced = outcome.value;
        return { ...session, e14: outcome.value };
      });
      if (issues) {
        setSaveStatus('idle');
        return err(issues);
      }
      if (!result.ok) {
        setSaveStatus('error');
        setSaveError(result.error.message);
        return err([
          {
            code: 'V-E14-14',
            field: 'storage',
            message:
              'Não foi possível salvar no navegador. Tente novamente ou preserve os dados antes de sair.',
            severity: 'error',
          },
        ]);
      }
      setSaveStatus('saved');
      setSaveError(null);
      return ok(produced ?? state);
    },
    [mutate, services.now, services.newId, state],
  );

  const value = useMemo<E14Value>(
    () => ({ content, reference, state, evaluation, ready, saveStatus, saveError, run }),
    [content, reference, state, evaluation, ready, saveStatus, saveError, run],
  );
  return <E14Context value={value}>{children}</E14Context>;
}

export function useE14(): E14Value {
  const value = useContext(E14Context);
  if (!value) throw new Error('useE14 deve ser usado dentro de E14Provider');
  return value;
}
