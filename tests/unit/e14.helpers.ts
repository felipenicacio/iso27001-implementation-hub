import { loadE14Content } from '../../src/app/e14Content.ts';
import type { CommandDeps, CommandResult, LineInput } from '../../src/domain/e14/commands.ts';
import {
  blankLineInput,
  confirmCompletion,
  confirmReview,
  createEvidence,
  recordExamination,
  saveLine,
  saveReflection,
} from '../../src/domain/e14/commands.ts';
import { referenceFrom } from '../../src/domain/e14/rules.ts';
import type { Reference } from '../../src/domain/e14/rules.ts';
import { emptyE14State } from '../../src/domain/e14/schema.ts';
import type { E14State } from '../../src/domain/e14/schema.ts';
import { loadCatalog } from './helpers.tsx';

export const content = loadE14Content(loadCatalog());
export const ref: Reference = referenceFrom(content);

export function makeDeps(): CommandDeps & { tick: () => void } {
  let counter = 0;
  let minute = 0;
  return {
    now: () => new Date(Date.UTC(2026, 11, 16, 12, minute, 0)),
    newId: () => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`,
    tick: () => {
      minute += 1;
    },
  };
}

export function must(result: CommandResult): E14State {
  if (!result.ok) throw new Error(`comando falhou: ${JSON.stringify(result.error)}`);
  return result.value;
}

export const line01 = (evidenceLinks: string[]): LineInput => ({
  ...blankLineInput('EX14-01'),
  necessityState: 'necessary',
  necessityRationale: 'Há risco de acesso indevido ao sistema fictício.',
  needBasis: 'risk',
  inclusionState: 'included',
  inclusionRationale: 'O controle trata o risco descrito.',
  declaredImplementationState: 'implemented',
  declarationRationale: 'Regra definida e amostra de execução.',
  evidenceLinks,
});

export const line02: LineInput = {
  ...blankLineInput('EX14-02'),
  necessityState: 'not_necessary',
  necessityRationale: 'O ambiente fictício não possui o ativo físico.',
  needBasis: 'reasoned_context',
  inclusionState: 'excluded',
  inclusionRationale: 'Exclusão justificada pelo contexto do exemplo.',
};

export function addExample(
  state: E14State,
  id: Parameters<typeof createEvidence>[1] & object,
  deps: CommandDeps,
) {
  return must(createEvidence(state, id, ref, deps));
}

export function evidenceId(state: E14State, exampleRef: string): string {
  const found = state.evidence.find(
    (e) => e.originKind === 'authorized_example' && e.exampleRef === exampleRef,
  );
  if (!found) throw new Error(`evidência ${exampleRef} ausente`);
  return found.id;
}

/** Caminho feliz completo: C01 a C06 atendidos (exceto a confirmação final). */
export function readyState(deps = makeDeps()): {
  state: E14State;
  deps: ReturnType<typeof makeDeps>;
} {
  let s = emptyE14State();
  s = must(
    saveReflection(
      s,
      { text: 'Necessidade, inclusão e implementação são decisões distintas.', confirmed: true },
      deps,
    ),
  );
  s = must(
    createEvidence(s, { originKind: 'authorized_example', exampleRef: 'EV14-01' }, ref, deps),
  );
  s = must(
    createEvidence(s, { originKind: 'authorized_example', exampleRef: 'EV14-02' }, ref, deps),
  );
  s = must(
    createEvidence(s, { originKind: 'authorized_example', exampleRef: 'EV14-04' }, ref, deps),
  );
  s = must(
    saveLine(
      s,
      line01([evidenceId(s, 'EV14-01'), evidenceId(s, 'EV14-02')]),
      'register',
      ref,
      deps,
    ),
  );
  s = must(saveLine(s, line02, 'register', ref, deps));
  s = must(
    confirmReview(
      s,
      content.reviewChecklist.map((i) => i.id),
      ref,
      deps,
    ),
  );
  for (const line of s.deliverable?.lines ?? []) {
    deps.tick();
    const questions = content.audit.questions.filter(
      (q) =>
        q.appliesTo === 'all' ||
        (q.appliesTo === 'included' && line.inclusionState === 'included') ||
        (q.appliesTo === 'implemented' && line.declaredImplementationState === 'implemented') ||
        (q.appliesTo === 'excluded' && line.inclusionState === 'excluded'),
    );
    s = must(
      recordExamination(
        s,
        {
          lineId: line.id,
          reviewItems: questions.map((q) => ({ questionId: q.id, answer: 'sufficient' as const })),
          conclusionKind: 'supported_in_example',
          rationale: 'Os registros sustentam o estado declarado neste exemplo.',
          limitations: 'Vale somente para o exemplo e a amostra fornecidos.',
          followUp: '',
        },
        ref,
        deps,
      ),
    );
  }
  return { state: s, deps };
}

export function complete(state: E14State, deps: CommandDeps): E14State {
  return must(confirmCompletion(state, ref, deps));
}
