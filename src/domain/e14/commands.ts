import type { EvidenceExampleId, FragmentId, QuestionId, ReviewItemId } from '../content/schema.ts';
import { err, ok } from '../../shared/result.ts';
import type { Result } from '../../shared/result.ts';
import { E14_LIMITS } from './schema.ts';
import type {
  ConclusionKind,
  Deliverable,
  E14State,
  Evidence,
  Examination,
  ImplementationState,
  InclusionState,
  NecessityState,
  NeedBasis,
  SoALine,
} from './schema.ts';
import {
  MESSAGES,
  completionBasis,
  describeLine,
  evaluateExercise,
  findEvidence,
  hasErrors,
  implementationNeedsMoreEvidence,
  questionsFor,
  reviewBasis,
  validateLine,
} from './rules.ts';
import type { Reference, RuleIssue } from './rules.ts';

/** Comandos puros do exercício E14: cada um devolve novo estado ou a lista de problemas. */

export interface CommandDeps {
  now: () => Date;
  newId: () => string;
}

export type CommandResult = Result<E14State, RuleIssue[]>;

const iso = (deps: CommandDeps): string => deps.now().toISOString();

const fail = (code: RuleIssue['code'], field: string, message: string): CommandResult =>
  err([{ code, field, message, severity: 'error' }]);

export const DEFAULT_DELIVERABLE_TITLE = 'SoA ilustrativa E14';

function ensureDeliverable(state: E14State, deps: CommandDeps): Deliverable {
  if (state.deliverable) return state.deliverable;
  const at = iso(deps);
  return {
    id: deps.newId(),
    title: DEFAULT_DELIVERABLE_TITLE,
    createdAt: at,
    updatedAt: at,
    lines: [],
    reviewConfirmations: [],
  };
}

// ----- Leitura e reflexão (AC-14, C01) -----

export function setReading(state: E14State, done: boolean, deps: CommandDeps): CommandResult {
  return ok({ ...state, reading: done ? { done: true, at: iso(deps) } : { done: false } });
}

export function saveReflection(
  state: E14State,
  input: { text: string; confirmed: boolean },
  deps: CommandDeps,
): CommandResult {
  const text = input.text.trim();
  if (text.length > E14_LIMITS.reflection) {
    return fail('V-E14-15', 'reflection', MESSAGES['V-E14-15']);
  }
  if (input.confirmed && text.length === 0) {
    return fail('V-E14-06', 'reflection', 'Escreva a reflexão antes de confirmá-la.');
  }
  const at = iso(deps);
  const previous = state.reflection;
  // Editar o texto desfaz a confirmação anterior: a confirmação vale para o texto confirmado.
  const textChanged = !previous || previous.text !== text;
  const keepStamp = !textChanged && previous?.confirmed === true && previous.confirmedAt;
  const next = {
    text,
    confirmed: input.confirmed,
    updatedAt: at,
    ...(input.confirmed ? { confirmedAt: keepStamp ? keepStamp : at } : {}),
  };
  return ok({ ...state, reflection: next });
}

export function setDeliverableTitle(
  state: E14State,
  title: string,
  deps: CommandDeps,
): CommandResult {
  const value = title.trim();
  if (value.length === 0) return fail('V-E14-06', 'title', 'Informe o título do entregável.');
  if (value.length > E14_LIMITS.title) return fail('V-E14-15', 'title', MESSAGES['V-E14-15']);
  const deliverable = ensureDeliverable(state, deps);
  return ok({
    ...state,
    deliverable: { ...deliverable, title: value, updatedAt: iso(deps) },
  });
}

// ----- Linhas da SoA (LAB-14) -----

export interface LineInput {
  exampleId: FragmentId;
  necessityState: NecessityState;
  necessityRationale: string;
  needBasis: NeedBasis | null;
  customControlTitle: string;
  inclusionState: InclusionState | null;
  inclusionRationale: string;
  declaredImplementationState: ImplementationState | null;
  declarationRationale: string;
  evidenceLinks: string[];
}

export function blankLineInput(exampleId: FragmentId): LineInput {
  return {
    exampleId,
    necessityState: 'undecided',
    necessityRationale: '',
    needBasis: null,
    customControlTitle: '',
    inclusionState: null,
    inclusionRationale: '',
    declaredImplementationState: null,
    declarationRationale: '',
    evidenceLinks: [],
  };
}

export function lineToInput(line: SoALine): LineInput {
  return {
    exampleId: line.exampleId,
    necessityState: line.necessityState,
    necessityRationale: line.necessityRationale,
    needBasis: line.needBasis,
    customControlTitle: line.customControlTitle,
    inclusionState: line.inclusionState,
    inclusionRationale: line.inclusionRationale,
    declaredImplementationState: line.declaredImplementationState,
    declarationRationale: line.declarationRationale,
    evidenceLinks: [...line.evidenceLinks],
  };
}

const sameContent = (a: LineInput, b: LineInput): boolean =>
  JSON.stringify({ ...a, evidenceLinks: [...a.evidenceLinks].sort() }) ===
  JSON.stringify({ ...b, evidenceLinks: [...b.evidenceLinks].sort() });

/**
 * Salva uma linha como rascunho ou a registra. Qualquer alteração de conteúdo incrementa a revisão
 * da linha e a devolve a rascunho, o que invalida somente os resultados que consumiram a revisão
 * anterior (E14 seção 6.4). Valores inválidos nunca são truncados: o erro devolve o que corrigir.
 */
export function saveLine(
  state: E14State,
  input: LineInput,
  mode: 'draft' | 'register',
  ref: Reference,
  deps: CommandDeps,
): CommandResult {
  const description = describeLine(input.exampleId, ref);
  if (!description) return fail('V-E14-03', 'exampleId', MESSAGES['V-E14-03']);

  const deliverable = ensureDeliverable(state, deps);
  const existing = deliverable.lines.find((l) => l.exampleId === input.exampleId);
  if (!existing && deliverable.lines.length >= E14_LIMITS.lines) {
    return fail('V-E14-15', 'exampleId', MESSAGES['V-E14-15']);
  }

  const at = iso(deps);
  const clean: LineInput = {
    ...input,
    necessityRationale: input.necessityRationale.trim(),
    customControlTitle: input.customControlTitle.trim(),
    inclusionRationale: input.inclusionRationale.trim(),
    declarationRationale: input.declarationRationale.trim(),
  };
  const contentChanged = !existing || !sameContent(lineToInput(existing), clean);
  const status = mode === 'register' ? 'registered' : 'draft';
  const candidate: SoALine = {
    id: existing?.id ?? deps.newId(),
    exampleId: clean.exampleId,
    revision: existing ? existing.revision + (contentChanged ? 1 : 0) : 1,
    status,
    necessityState: clean.necessityState,
    necessityRationale: clean.necessityRationale,
    needBasis: clean.needBasis,
    customControlTitle: clean.customControlTitle,
    inclusionState: clean.inclusionState,
    inclusionRationale: clean.inclusionRationale,
    declaredImplementationState: clean.declaredImplementationState,
    declarationRationale: clean.declarationRationale,
    evidenceLinks: clean.evidenceLinks,
    updatedAt: at,
  };

  const issues = validateLine(candidate, state, ref, mode);
  if (hasErrors(issues)) return err(issues);

  // Mudar apenas o status (rascunho para registrada) sem mudar o conteúdo não cria nova revisão
  // de conteúdo, mas um registro idêntico a um já registrado é idempotente.
  const lines = existing
    ? deliverable.lines.map((l) => (l.id === existing.id ? candidate : l))
    : [...deliverable.lines, candidate];
  return ok({
    ...state,
    deliverable: { ...deliverable, lines, updatedAt: at },
  });
}

/** Descarta evidências arquivadas que nenhum exame consome mais (nenhum histórico depende delas). */
function pruneEvidence(state: E14State): E14State {
  const referenced = new Set(
    state.examinations.flatMap((e) => e.evidenceRefs.map((r) => r.evidenceId)),
  );
  return {
    ...state,
    evidence: state.evidence.filter((e) => e.status === 'active' || referenced.has(e.id)),
  };
}

export function removeLine(state: E14State, lineId: string, deps: CommandDeps): CommandResult {
  const deliverable = state.deliverable;
  if (!deliverable?.lines.some((l) => l.id === lineId)) {
    return fail('E14-STATE', 'lineId', 'A linha não existe mais.');
  }
  return ok(
    pruneEvidence({
      ...state,
      deliverable: {
        ...deliverable,
        lines: deliverable.lines.filter((l) => l.id !== lineId),
        updatedAt: iso(deps),
      },
      examinations: state.examinations.filter((e) => e.lineId !== lineId),
      completion: null,
    }),
  );
}

// ----- Evidências (LAB-14) -----

export type EvidenceInput =
  | { originKind: 'authorized_example'; exampleRef: EvidenceExampleId; analysisNote?: string }
  | {
      originKind: 'synthetic_record';
      title: string;
      description: string;
      contextAndLimitation: string;
      analysisNote?: string;
    };

const trimmed = (value: string | undefined): string => (value ?? '').trim();

function evidenceIssues(input: EvidenceInput): RuleIssue[] {
  const issues: RuleIssue[] = [];
  const err_ = (code: RuleIssue['code'], field: string, message: string) =>
    issues.push({ code, field, message, severity: 'error' });
  if (trimmed(input.analysisNote).length > E14_LIMITS.note) {
    err_('V-E14-15', 'analysisNote', MESSAGES['V-E14-15']);
  }
  if (input.originKind === 'synthetic_record') {
    const title = trimmed(input.title);
    const description = trimmed(input.description);
    const context = trimmed(input.contextAndLimitation);
    if (title.length === 0) err_('V-E14-06', 'title', 'Informe o título da evidência.');
    else if (title.length > E14_LIMITS.title) err_('V-E14-15', 'title', MESSAGES['V-E14-15']);
    if (description.length === 0)
      err_('V-E14-06', 'description', 'Descreva o registro sintético (somente dados fictícios).');
    else if (description.length > E14_LIMITS.evidenceDescription)
      err_('V-E14-15', 'description', MESSAGES['V-E14-15']);
    if (context.length === 0)
      err_('V-E14-06', 'contextAndLimitation', 'Informe o contexto e a limitação do material.');
    else if (context.length > E14_LIMITS.evidenceContext)
      err_('V-E14-15', 'contextAndLimitation', MESSAGES['V-E14-15']);
  }
  return issues;
}

export function createEvidence(
  state: E14State,
  input: EvidenceInput,
  ref: Reference,
  deps: CommandDeps,
): CommandResult {
  const issues = evidenceIssues(input);
  const active = state.evidence.filter((e) => e.status === 'active');
  if (active.length >= E14_LIMITS.activeEvidence) {
    issues.push({
      code: 'V-E14-15',
      field: 'evidence',
      message: MESSAGES['V-E14-15'],
      severity: 'error',
    });
  }
  if (input.originKind === 'authorized_example') {
    if (!ref.evidences.some((e) => e.id === input.exampleRef)) {
      issues.push({
        code: 'V-E14-03',
        field: 'exampleRef',
        message: MESSAGES['V-E14-03'],
        severity: 'error',
      });
    } else if (
      active.some((e) => e.originKind === 'authorized_example' && e.exampleRef === input.exampleRef)
    ) {
      issues.push({
        code: 'V-E14-02',
        field: 'exampleRef',
        message: 'Já existe um registro local ativo a partir deste exemplo. Revise o existente.',
        severity: 'error',
      });
    }
  }
  if (issues.length > 0) return err(issues);

  const at = iso(deps);
  const base = {
    id: deps.newId(),
    revision: 1,
    status: 'active' as const,
    analysisNote: trimmed(input.analysisNote),
    createdAt: at,
    updatedAt: at,
  };
  const evidence: Evidence =
    input.originKind === 'authorized_example'
      ? { ...base, originKind: 'authorized_example', exampleRef: input.exampleRef }
      : {
          ...base,
          originKind: 'synthetic_record',
          title: trimmed(input.title),
          description: trimmed(input.description),
          contextAndLimitation: trimmed(input.contextAndLimitation),
        };
  return ok({ ...state, evidence: [...state.evidence, evidence] });
}

export type EvidencePatch = {
  title?: string;
  description?: string;
  contextAndLimitation?: string;
  analysisNote?: string;
};

export function updateEvidence(
  state: E14State,
  id: string,
  patch: EvidencePatch,
  deps: CommandDeps,
): CommandResult {
  const evidence = findEvidence(state, id);
  if (!evidence || evidence.status !== 'active') {
    return fail('V-E14-09', 'evidence', MESSAGES['V-E14-09']);
  }
  const analysisNote =
    patch.analysisNote === undefined ? evidence.analysisNote : trimmed(patch.analysisNote);
  let next: Evidence;
  if (evidence.originKind === 'synthetic_record') {
    next = {
      ...evidence,
      title: patch.title === undefined ? evidence.title : trimmed(patch.title),
      description:
        patch.description === undefined ? evidence.description : trimmed(patch.description),
      contextAndLimitation:
        patch.contextAndLimitation === undefined
          ? evidence.contextAndLimitation
          : trimmed(patch.contextAndLimitation),
      analysisNote,
    };
    const issues = evidenceIssues({
      originKind: 'synthetic_record',
      title: next.title,
      description: next.description,
      contextAndLimitation: next.contextAndLimitation,
      analysisNote,
    });
    if (issues.length > 0) return err(issues);
  } else {
    next = { ...evidence, analysisNote };
    const issues = evidenceIssues({
      originKind: 'authorized_example',
      exampleRef: evidence.exampleRef,
      analysisNote,
    });
    if (issues.length > 0) return err(issues);
  }
  if (
    JSON.stringify({ ...next, updatedAt: '', revision: 0 }) ===
    JSON.stringify({ ...evidence, updatedAt: '', revision: 0 })
  ) {
    return ok(state);
  }
  const updated: Evidence = { ...next, revision: evidence.revision + 1, updatedAt: iso(deps) };
  return ok({
    ...state,
    evidence: state.evidence.map((e) => (e.id === id ? updated : e)),
  });
}

/**
 * Remove (arquiva) uma evidência: desfaz os vínculos ativos, devolve as linhas afetadas a rascunho
 * com nova revisão e preserva o registro como histórico dos exames que o consumiram (sem órfãos ativos).
 */
export function removeEvidence(state: E14State, id: string, deps: CommandDeps): CommandResult {
  const evidence = findEvidence(state, id);
  if (!evidence || evidence.status !== 'active') {
    return fail('V-E14-09', 'evidence', MESSAGES['V-E14-09']);
  }
  const at = iso(deps);
  const deliverable = state.deliverable
    ? {
        ...state.deliverable,
        updatedAt: at,
        lines: state.deliverable.lines.map((line) =>
          line.evidenceLinks.includes(id)
            ? {
                ...line,
                evidenceLinks: line.evidenceLinks.filter((l) => l !== id),
                revision: line.revision + 1,
                status: 'draft' as const,
                updatedAt: at,
              }
            : line,
        ),
      }
    : null;
  const referenced = new Set(
    state.examinations.flatMap((e) => e.evidenceRefs.map((r) => r.evidenceId)),
  );
  const evidenceList = referenced.has(id)
    ? state.evidence.map((e) =>
        e.id === id ? { ...e, status: 'removed' as const, updatedAt: at } : e,
      )
    : state.evidence.filter((e) => e.id !== id);
  return ok({ ...state, deliverable, evidence: evidenceList });
}

// ----- Revisão do entregável (C05) -----

export function confirmReview(
  state: E14State,
  itemIds: ReviewItemId[],
  ref: Reference,
  deps: CommandDeps,
): CommandResult {
  const deliverable = state.deliverable;
  const evaluation = evaluateExercise(state, ref);
  const structureMet = evaluation.criteria.find((c) => c.id === 'C02')?.met ?? false;
  if (!deliverable || !structureMet) {
    return fail(
      'V-E14-11',
      'review',
      'Registre as linhas válidas do entregável antes de confirmar a revisão.',
    );
  }
  const basis = reviewBasis(state);
  const at = iso(deps);
  const unique = [...new Set(itemIds)].filter((id) => ref.reviewItemIds.includes(id));
  return ok({
    ...state,
    deliverable: {
      ...deliverable,
      updatedAt: at,
      reviewConfirmations: unique.map((itemId) => ({
        itemId,
        basis,
        method: 'self_review' as const,
        confirmedAt: at,
      })),
    },
  });
}

// ----- Exame educacional (AUD-14, C06) -----

export interface ExaminationInput {
  lineId: string;
  reviewItems: { questionId: QuestionId; answer: 'sufficient' | 'insufficient' }[];
  conclusionKind: ConclusionKind;
  rationale: string;
  limitations: string;
  followUp: string;
}

export function recordExamination(
  state: E14State,
  input: ExaminationInput,
  ref: Reference,
  deps: CommandDeps,
): CommandResult {
  const line = state.deliverable?.lines.find((l) => l.id === input.lineId);
  if (!line || line.status !== 'registered') {
    return fail('E14-STATE', 'lineId', 'Registre a linha no Laboratório antes de examiná-la.');
  }
  const issues: RuleIssue[] = [];
  const add = (code: RuleIssue['code'], field: string, message: string) =>
    issues.push({ code, field, message, severity: 'error' });

  const rationale = input.rationale.trim();
  const limitations = input.limitations.trim();
  const followUp = input.followUp.trim();
  if (rationale.length === 0) add('V-E14-06', 'rationale', 'Justifique a conclusão do exame.');
  else if (rationale.length > E14_LIMITS.rationale)
    add('V-E14-15', 'rationale', MESSAGES['V-E14-15']);
  if (limitations.length === 0)
    add('V-E14-06', 'limitations', 'Registre as limitações da análise.');
  else if (limitations.length > E14_LIMITS.rationale)
    add('V-E14-15', 'limitations', MESSAGES['V-E14-15']);
  if (followUp.length > E14_LIMITS.rationale) add('V-E14-15', 'followUp', MESSAGES['V-E14-15']);
  if (input.conclusionKind !== 'supported_in_example' && followUp.length === 0) {
    add(
      'V-E14-06',
      'followUp',
      'Indique a próxima análise ou o ajuste necessário quando a conclusão não for sustentada.',
    );
  }

  const applicable = questionsFor(line, ref);
  const answered = new Map(input.reviewItems.map((r) => [r.questionId, r.answer] as const));
  for (const question of applicable) {
    if (!answered.has(question.id)) {
      add('V-E14-06', `question-${question.id}`, `Responda à questão ${question.id}.`);
    }
  }

  if (input.conclusionKind === 'supported_in_example') {
    const insufficientAnswer = applicable.some((q) => answered.get(q.id) === 'insufficient');
    const needsMore = implementationNeedsMoreEvidence(line, state, ref);
    const impNoEvidence =
      line.inclusionState === 'included' &&
      line.declaredImplementationState === 'implemented' &&
      line.evidenceLinks.length === 0;
    if (insufficientAnswer || needsMore || impNoEvidence) {
      add('V-E14-12', 'conclusionKind', MESSAGES['V-E14-12']);
    }
  }
  if (issues.length > 0) return err(issues);

  const evidenceRefs = line.evidenceLinks.flatMap((id) => {
    const evidence = findEvidence(state, id);
    return evidence && evidence.status === 'active'
      ? [{ evidenceId: id, revision: evidence.revision }]
      : [];
  });
  const exam: Examination = {
    id: deps.newId(),
    lineId: line.id,
    lineRevision: line.revision,
    method: 'documentary',
    criterionRef: ref.criterionRef,
    evidenceRefs,
    reviewItems: applicable.map((q) => ({
      questionId: q.id,
      answer: answered.get(q.id) ?? 'insufficient',
    })),
    conclusionKind: input.conclusionKind,
    rationale,
    limitations,
    followUp,
    examinedAt: iso(deps),
  };

  // Mantém o histórico recente por linha; exames mais antigos além do limite são descartados.
  const others = state.examinations.filter((e) => e.lineId !== line.id);
  const mine = [...state.examinations.filter((e) => e.lineId === line.id), exam]
    .sort((a, b) => a.examinedAt.localeCompare(b.examinedAt))
    .slice(-E14_LIMITS.examinationsPerLine);
  return ok(pruneEvidence({ ...state, examinations: [...others, ...mine] }));
}

// ----- Conclusão -----

export function confirmCompletion(
  state: E14State,
  ref: Reference,
  deps: CommandDeps,
): CommandResult {
  const evaluation = evaluateExercise(state, ref);
  const pending = evaluation.criteria.filter((c) => !c.met);
  if (pending.length > 0) {
    return err(
      pending.map((c) => ({
        code: 'E14-STATE' as const,
        field: c.id,
        message: `Critério ${c.id} pendente: ${c.reasons[0]?.text ?? 'revise o critério.'}`,
        severity: 'error' as const,
      })),
    );
  }
  return ok({
    ...state,
    completion: { confirmedAt: iso(deps), basis: completionBasis(state) },
  });
}

export function reopenCompletion(state: E14State): CommandResult {
  return ok({ ...state, completion: null });
}
