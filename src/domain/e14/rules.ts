import type {
  AuditQuestion,
  CriterionId,
  E14Content,
  EvidenceExample,
  Fragment,
  FragmentId,
  ReviewItemId,
} from '../content/schema.ts';
import { routes } from '../../shared/routes.ts';
import { E14_LIMITS } from './schema.ts';
import type { E14State, Evidence, Examination, SoALine } from './schema.ts';

/**
 * Regras do exercício E14: validações V-E14-01 a V-E14-16, critérios C01 a C06, revisões e
 * invalidação seletiva. Funções puras, sem React, navegador ou IA (RN E14, MD, EF).
 * Texto livre nunca é avaliado semanticamente: só estrutura, limites e fixtures classificadas.
 */

export type IssueCode =
  | 'V-E14-01'
  | 'V-E14-02'
  | 'V-E14-03'
  | 'V-E14-04'
  | 'V-E14-05'
  | 'V-E14-06'
  | 'V-E14-07'
  | 'V-E14-08'
  | 'V-E14-09'
  | 'V-E14-10'
  | 'V-E14-11'
  | 'V-E14-12'
  | 'V-E14-13'
  | 'V-E14-14'
  | 'V-E14-15'
  | 'V-E14-16'
  | 'E14-STATE';

export interface RuleIssue {
  code: IssueCode;
  /** Campo afetado, para resumo de erros e foco. */
  field: string;
  message: string;
  /** Aviso não impede o registro (ex.: V-E14-10); erro impede. */
  severity: 'error' | 'warning';
}

export const MESSAGES = {
  'V-E14-01': 'Registre os dois fragmentos obrigatórios: uma inclusão e uma exclusão.',
  'V-E14-02': 'Este exemplo já está na SoA ilustrativa. Revise a linha existente.',
  'V-E14-03': 'Selecione uma referência disponível no exercício.',
  'V-E14-04': 'Revise a necessidade à luz da decisão fornecida pelo fragmento.',
  'V-E14-05':
    'Controle necessário deve ser incluído. A exclusão deste exercício se aplica à referência do Anexo A não necessária.',
  'V-E14-06': 'Explique a decisão e a relação com o motivo do fragmento.',
  'V-E14-07a': 'Informe a situação do controle incluído.',
  'V-E14-07b': 'Estado de implementação não se aplica a esta linha excluída.',
  'V-E14-08':
    'Vincule evidência que sustente a implementação declarada no exercício. A justificativa e a existência de uma política não demonstram execução por si só.',
  'V-E14-09': 'A referência não está disponível ou não corresponde ao fragmento. Revise o vínculo.',
  'V-E14-10':
    'O material selecionado demonstra apenas intenção, planejamento ou uma afirmação sem sustentação. Acrescente evidência de execução e reavalie a declaração.',
  'V-E14-11': 'Revise as justificativas, o estado declarado e as relações antes de confirmar.',
  'V-E14-12':
    'A declaração de implementação ainda não está sustentada neste exame. Ajuste a evidência ou revise a declaração de forma coerente.',
  'V-E14-13': 'Um registro usado nesta análise mudou. Revise os critérios e o exame afetados.',
  'V-E14-14':
    'Não foi possível salvar no navegador. Tente novamente ou preserve os dados antes de sair.',
  'V-E14-15': 'O limite deste exercício foi atingido. Reduza o conteúdo ou revise os vínculos.',
  'V-E14-16': 'Não foi possível restaurar este arquivo. Confira a versão e o escopo do exercício.',
} as const;

function issue(
  code: IssueCode,
  field: string,
  message: string,
  severity: 'error' | 'warning' = 'error',
): RuleIssue {
  return { code, field, message, severity };
}

/** Referência editorial consumida pelas regras (derivada do conteúdo aprovado, nunca do usuário). */
export interface Reference {
  fragments: Fragment[];
  evidences: EvidenceExample[];
  questions: AuditQuestion[];
  criterionRef: string;
  reviewItemIds: ReviewItemId[];
}

export function referenceFrom(content: E14Content): Reference {
  return {
    fragments: content.fragments,
    evidences: content.evidences,
    questions: content.audit.questions,
    criterionRef: content.audit.criterionRef,
    reviewItemIds: content.reviewChecklist.map((i) => i.id),
  };
}

export const REQUIRED_FRAGMENTS: FragmentId[] = ['EX14-01', 'EX14-02'];

const fragmentOf = (ref: Reference, id: string): Fragment | undefined =>
  ref.fragments.find((f) => f.id === id);

export function findEvidence(state: E14State, id: string): Evidence | undefined {
  return state.evidence.find((e) => e.id === id);
}

export function activeEvidence(state: E14State): Evidence[] {
  return state.evidence.filter((e) => e.status === 'active');
}

/** Material de exemplo de uma evidência (nula para registro sintético próprio). */
export function exampleOf(evidence: Evidence, ref: Reference): EvidenceExample | undefined {
  return evidence.originKind === 'authorized_example'
    ? ref.evidences.find((e) => e.id === evidence.exampleRef)
    : undefined;
}

/** Papéis que, sozinhos, não sustentam uma declaração de implementação (V-E14-10). */
const NOT_EXECUTION_ROLES = new Set([
  'procedure',
  'planning',
  'unsupported_claim',
  'additional_planning',
  'exclusion_support',
]);

/**
 * V-E14-10: regra determinística somente para fixtures classificadas. Texto livre de registros
 * próprios nunca dispara a regra (a pertinência é análise qualitativa do estudante).
 */
export function implementationNeedsMoreEvidence(
  line: SoALine,
  state: E14State,
  ref: Reference,
): boolean {
  if (line.inclusionState !== 'included' || line.declaredImplementationState !== 'implemented') {
    return false;
  }
  const linked = line.evidenceLinks
    .map((id) => findEvidence(state, id))
    .filter((e): e is Evidence => !!e && e.status === 'active');
  if (linked.length === 0) return false;
  const roles = linked.map((e) => exampleOf(e, ref)?.role ?? 'own_record');
  const hasExecution = roles.some((r) => r === 'execution_sample' || r === 'own_record');
  return !hasExecution && roles.every((r) => NOT_EXECUTION_ROLES.has(r));
}

export interface LineDescription {
  fragment: Fragment;
  originKind: 'annex_a' | 'additional';
  normativeItemId?: string;
  referenceLabel: string;
  label: string;
}

export function describeLine(exampleId: FragmentId, ref: Reference): LineDescription | null {
  const fragment = fragmentOf(ref, exampleId);
  if (!fragment) return null;
  const description: LineDescription = {
    fragment,
    originKind: fragment.originKind,
    referenceLabel: fragment.referenceLabel,
    label:
      fragment.originKind === 'annex_a'
        ? `${fragment.referenceLabel} ${fragment.shortTitle}`
        : `${fragment.shortTitle} (${fragment.id})`,
  };
  if (fragment.normativeItemId) description.normativeItemId = fragment.normativeItemId;
  return description;
}

export type LineMode = 'draft' | 'register';

/** Valida uma linha. No rascunho, só limites e integridade de referências; no registro, tudo. */
export function validateLine(
  line: SoALine,
  state: E14State,
  ref: Reference,
  mode: LineMode,
): RuleIssue[] {
  const issues: RuleIssue[] = [];
  const description = describeLine(line.exampleId, ref);
  if (!description) {
    return [issue('V-E14-03', 'exampleId', MESSAGES['V-E14-03'])];
  }

  const tooLong = (field: string, value: string, max: number) => {
    if (value.length > max) issues.push(issue('V-E14-15', field, MESSAGES['V-E14-15']));
  };
  tooLong('necessityRationale', line.necessityRationale, E14_LIMITS.rationale);
  tooLong('customControlTitle', line.customControlTitle, E14_LIMITS.customControlTitle);
  tooLong('inclusionRationale', line.inclusionRationale, E14_LIMITS.rationale);
  tooLong('declarationRationale', line.declarationRationale, E14_LIMITS.rationale);
  if (line.evidenceLinks.length > E14_LIMITS.linksPerLine) {
    issues.push(issue('V-E14-15', 'evidenceLinks', MESSAGES['V-E14-15']));
  }
  if (new Set(line.evidenceLinks).size !== line.evidenceLinks.length) {
    issues.push(issue('V-E14-02', 'evidenceLinks', 'Esta evidência já está vinculada à linha.'));
  }

  for (const id of line.evidenceLinks) {
    const evidence = findEvidence(state, id);
    const example = evidence ? exampleOf(evidence, ref) : undefined;
    const mismatched =
      !!example && example.fragmentId !== null && example.fragmentId !== line.exampleId;
    if (!evidence || evidence.status !== 'active' || mismatched) {
      issues.push(issue('V-E14-09', 'evidenceLinks', MESSAGES['V-E14-09']));
      break;
    }
  }

  if (mode === 'draft') return issues;

  const required = (field: string, value: string, message: string) => {
    if (value.trim().length === 0) issues.push(issue('V-E14-06', field, message));
  };

  // Necessidade (V-E14-04) e coerência com a decisão (V-E14-05).
  if (line.necessityState === 'undecided') {
    issues.push(issue('V-E14-04', 'necessityState', MESSAGES['V-E14-04']));
  } else if (line.necessityState !== description.fragment.premise) {
    issues.push(issue('V-E14-04', 'necessityState', MESSAGES['V-E14-04']));
  }
  required('necessityRationale', line.necessityRationale, MESSAGES['V-E14-06']);
  if (line.needBasis === null) {
    issues.push(
      issue(
        'V-E14-06',
        'needBasis',
        'Selecione o tipo de motivo da necessidade (risco, obrigação ou contexto).',
      ),
    );
  }
  if (description.originKind === 'additional') {
    required(
      'customControlTitle',
      line.customControlTitle,
      'Informe o título autoral do controle adicional.',
    );
  } else if (line.customControlTitle.trim().length > 0) {
    issues.push(issue('V-E14-03', 'customControlTitle', MESSAGES['V-E14-03']));
  }

  if (line.inclusionState === null) {
    issues.push(
      issue('V-E14-05', 'inclusionState', 'Informe se o controle é incluído ou excluído na SoA.'),
    );
  } else {
    if (line.necessityState === 'necessary' && line.inclusionState === 'excluded') {
      issues.push(issue('V-E14-05', 'inclusionState', MESSAGES['V-E14-05']));
    }
    if (line.necessityState === 'not_necessary' && line.inclusionState === 'included') {
      issues.push(
        issue(
          'V-E14-05',
          'inclusionState',
          'Referência não necessária não deve ser incluída. Registre a exclusão da referência do Anexo A.',
        ),
      );
    }
    if (description.originKind === 'additional' && line.inclusionState === 'excluded') {
      issues.push(issue('V-E14-05', 'inclusionState', MESSAGES['V-E14-05']));
    }
  }
  required('inclusionRationale', line.inclusionRationale, MESSAGES['V-E14-06']);

  if (line.inclusionState === 'included') {
    const state_ = line.declaredImplementationState;
    if (state_ === null || state_ === 'unknown') {
      issues.push(issue('V-E14-07', 'declaredImplementationState', MESSAGES['V-E14-07a']));
    }
    required('declarationRationale', line.declarationRationale, MESSAGES['V-E14-06']);
    if (state_ === 'implemented' && line.evidenceLinks.length === 0) {
      issues.push(issue('V-E14-08', 'evidenceLinks', MESSAGES['V-E14-08']));
    }
    if (implementationNeedsMoreEvidence(line, state, ref)) {
      issues.push(issue('V-E14-10', 'evidenceLinks', MESSAGES['V-E14-10'], 'warning'));
    }
  } else if (line.inclusionState === 'excluded') {
    if (line.declaredImplementationState !== null || line.declarationRationale.trim().length > 0) {
      issues.push(issue('V-E14-07', 'declaredImplementationState', MESSAGES['V-E14-07b']));
    }
  }
  return issues;
}

export const hasErrors = (issues: RuleIssue[]): boolean =>
  issues.some((i) => i.severity === 'error');

// ----- Exames e revisões atuais -----

/** Motivo pelo qual um exame não é mais atual, ou null se estiver atual. */
export function examinationStaleness(
  exam: Examination,
  state: E14State,
): 'line_changed' | 'evidence_changed' | 'line_removed' | null {
  const line = state.deliverable?.lines.find((l) => l.id === exam.lineId);
  if (!line) return 'line_removed';
  if (line.revision !== exam.lineRevision) return 'line_changed';
  for (const refd of exam.evidenceRefs) {
    const evidence = findEvidence(state, refd.evidenceId);
    if (!evidence || evidence.status !== 'active' || evidence.revision !== refd.revision) {
      return 'evidence_changed';
    }
  }
  return null;
}

export function examinationsFor(state: E14State, lineId: string): Examination[] {
  return state.examinations
    .filter((e) => e.lineId === lineId)
    .sort((a, b) => b.examinedAt.localeCompare(a.examinedAt));
}

/** Exame atual da linha: o mais recente vinculado à revisão exata da linha e das evidências. */
export function currentExamination(state: E14State, line: SoALine): Examination | null {
  for (const exam of examinationsFor(state, line.id)) {
    if (examinationStaleness(exam, state) === null) return exam;
  }
  return null;
}

/** Base da revisão do entregável: revisões das linhas e das evidências vinculadas. */
export function reviewBasis(state: E14State): string {
  const lines = [...(state.deliverable?.lines ?? [])].sort((a, b) =>
    a.exampleId.localeCompare(b.exampleId),
  );
  const linked = new Set(lines.flatMap((l) => l.evidenceLinks));
  const evidence = [...linked]
    .sort()
    .map((id) => `${id}@${findEvidence(state, id)?.revision ?? 0}`);
  return [
    ...lines.map((l) => `${l.exampleId}@${l.revision}:${l.status}`),
    ...evidence.map((e) => `ev:${e}`),
  ].join('|');
}

function completionBasis(state: E14State): string {
  const exams = (state.deliverable?.lines ?? [])
    .map((line) => currentExamination(state, line)?.id ?? 'none')
    .sort();
  return `${reviewBasis(state)}#${exams.join(',')}#${state.reflection?.confirmedAt ?? 'none'}`;
}

export function questionsFor(line: SoALine, ref: Reference): AuditQuestion[] {
  return ref.questions.filter((q) => {
    switch (q.appliesTo) {
      case 'all':
        return true;
      case 'included':
        return line.inclusionState === 'included';
      case 'implemented':
        return (
          line.inclusionState === 'included' && line.declaredImplementationState === 'implemented'
        );
      case 'excluded':
        return line.inclusionState === 'excluded';
    }
  });
}

// ----- Critérios C01 a C06 e estado do exercício -----

export interface Reason {
  text: string;
  to?: string;
}

export interface CriterionStatus {
  id: CriterionId;
  met: boolean;
  reasons: Reason[];
}

export type ExerciseStatus = 'not_started' | 'in_progress' | 'ready' | 'completed';

export interface StaleNotice {
  lineId: string;
  exampleId: FragmentId;
  message: string;
  to: string;
}

export interface ExerciseEvaluation {
  status: ExerciseStatus;
  /** Progresso do exercício demonstrativo: 0 de 1 ou 1 de 1. Nunca da etapa E14 integral nem de G3. */
  progress: { done: 0 | 1; total: 1 };
  criteria: CriterionStatus[];
  reopened: boolean;
  staleNotices: StaleNotice[];
  next: { label: string; to: string };
}

const sortedLines = (state: E14State): SoALine[] =>
  [...(state.deliverable?.lines ?? [])].sort((a, b) => a.exampleId.localeCompare(b.exampleId));

export function reviewConfirmedCurrent(state: E14State, itemId: ReviewItemId): boolean {
  const basis = reviewBasis(state);
  return !!state.deliverable?.reviewConfirmations.some(
    (c) => c.itemId === itemId && c.basis === basis,
  );
}

export function evaluateExercise(state: E14State, ref: Reference): ExerciseEvaluation {
  const lines = sortedLines(state);
  const byId = new Map(lines.map((l) => [l.exampleId, l] as const));
  const reasons: Record<CriterionId, Reason[]> = {
    C01: [],
    C02: [],
    C03: [],
    C04: [],
    C05: [],
    C06: [],
  };

  // C01
  const reflection = state.reflection;
  if (!reflection || reflection.text.trim().length === 0) {
    reasons.C01.push({ text: 'Registre a reflexão em palavras próprias.', to: routes.lesson });
  } else if (!reflection.confirmed) {
    reasons.C01.push({ text: 'Confirme a reflexão registrada.', to: routes.lesson });
  }

  // C02
  let structureOk = true;
  for (const id of REQUIRED_FRAGMENTS) {
    const line = byId.get(id);
    if (!line) {
      structureOk = false;
      reasons.C02.push({ text: MESSAGES['V-E14-01'], to: routes.labLine(id) });
    }
  }
  for (const line of lines) {
    const errors = validateLine(line, state, ref, 'register').filter((i) => i.severity === 'error');
    if (line.status !== 'registered' || errors.length > 0) {
      structureOk = false;
      reasons.C02.push({
        text: `A linha ${describeLine(line.exampleId, ref)?.label ?? line.exampleId} ainda não está registrada com os campos válidos.`,
        to: routes.labLine(line.exampleId),
      });
    }
  }

  // C03 e C06 sobre as linhas registradas
  const registered = lines.filter((l) => l.status === 'registered');
  if (registered.length === 0) {
    reasons.C03.push({ text: 'Registre as linhas da SoA antes do exame.', to: routes.lab });
    reasons.C06.push({ text: 'Não há linhas registradas para examinar.', to: routes.lab });
  }
  for (const line of registered) {
    const label = describeLine(line.exampleId, ref)?.label ?? line.exampleId;
    const exam = currentExamination(state, line);
    if (!exam) {
      reasons.C06.push({
        text: `Examine a linha ${label} em AUD-14 sobre a revisão atual.`,
        to: routes.auditLine(line.exampleId),
      });
      reasons.C03.push({
        text: `Sem exame atual da linha ${label}, a sustentação do estado declarado não foi analisada.`,
        to: routes.auditLine(line.exampleId),
      });
      continue;
    }
    if (exam.conclusionKind !== 'supported_in_example') {
      reasons.C03.push({
        text:
          exam.conclusionKind === 'insufficient_information'
            ? `O exame da linha ${label} registrou informação insuficiente. Revise o registro no Laboratório.`
            : `O exame da linha ${label} registrou declaração inconsistente. Revise o registro no Laboratório.`,
        to: routes.labLine(line.exampleId),
      });
    }
    if (implementationNeedsMoreEvidence(line, state, ref)) {
      reasons.C03.push({ text: MESSAGES['V-E14-10'], to: routes.labLine(line.exampleId) });
    }
  }

  // C04
  if (lines.length === 0) {
    reasons.C04.push({ text: 'Registre a base de necessidade em cada linha.', to: routes.lab });
  }
  for (const line of lines) {
    if (line.needBasis === null) {
      reasons.C04.push({
        text: `Informe o tipo de motivo da linha ${describeLine(line.exampleId, ref)?.label ?? line.exampleId}.`,
        to: routes.labLine(line.exampleId),
      });
    }
  }
  if (lines.length > 0 && !reviewConfirmedCurrent(state, 'Q-REV04')) {
    reasons.C04.push({
      text: 'Confirme o item Q-REV04 da revisão (vínculos e possibilidade de controles adicionais).',
      to: routes.lab,
    });
  }

  // C05
  if (!structureOk) {
    reasons.C05.push({ text: 'O entregável ainda não é válido (veja C02).', to: routes.lab });
  } else {
    const pending = ref.reviewItemIds.filter((id) => !reviewConfirmedCurrent(state, id));
    if (pending.length > 0) {
      reasons.C05.push({
        text: `Confirme a revisão sobre a versão atual: ${pending.join(', ')}.`,
        to: routes.lab,
      });
    }
  }

  const criteria: CriterionStatus[] = (['C01', 'C02', 'C03', 'C04', 'C05', 'C06'] as const).map(
    (id) => ({ id, met: reasons[id].length === 0, reasons: reasons[id] }),
  );
  const allMet = criteria.every((c) => c.met);

  const completionValid =
    !!state.completion && allMet && state.completion.basis === completionBasis(state);
  const reopened = !!state.completion && !completionValid;

  const staleNotices: StaleNotice[] = [];
  for (const line of lines) {
    const exams = examinationsFor(state, line.id);
    if (exams.length > 0 && !currentExamination(state, line)) {
      staleNotices.push({
        lineId: line.id,
        exampleId: line.exampleId,
        message: MESSAGES['V-E14-13'],
        to: routes.auditLine(line.exampleId),
      });
    }
  }

  const started =
    state.reading.done || !!state.reflection || !!state.deliverable || state.evidence.length > 0;
  const status: ExerciseStatus = completionValid
    ? 'completed'
    : allMet
      ? 'ready'
      : started
        ? 'in_progress'
        : 'not_started';

  return {
    status,
    progress: { done: completionValid ? 1 : 0, total: 1 },
    criteria,
    reopened,
    staleNotices,
    next: nextAction(status, criteria),
  };
}

function nextAction(
  status: ExerciseStatus,
  criteria: CriterionStatus[],
): { label: string; to: string } {
  if (status === 'completed') return { label: 'Revisar exercício', to: routes.lab };
  if (status === 'ready') return { label: 'Confirmar conclusão do exercício', to: routes.e14 };
  if (status === 'not_started') return { label: 'Iniciar exercício', to: routes.lab };
  const firstPending = criteria.find((c) => !c.met);
  const target = firstPending?.reasons[0]?.to ?? routes.lab;
  return { label: 'Continuar exercício', to: target };
}

// ----- Impacto de edições (prévia para diálogos de confirmação) -----

export interface Dependents {
  /** Existem exames atuais que seriam invalidados. */
  examinations: number;
  /** A confirmação de revisão do entregável seria reaberta. */
  review: boolean;
  /** O exercício concluído seria reaberto. */
  completion: boolean;
}

export function dependentsOfLine(state: E14State, lineId: string, ref: Reference): Dependents {
  const line = state.deliverable?.lines.find((l) => l.id === lineId);
  const exam = line ? currentExamination(state, line) : null;
  const evaluation = evaluateExercise(state, ref);
  return {
    examinations: exam ? 1 : 0,
    review: !!state.deliverable && state.deliverable.reviewConfirmations.length > 0,
    completion: evaluation.status === 'completed',
  };
}

export function dependentsOfEvidence(
  state: E14State,
  evidenceId: string,
  ref: Reference,
): Dependents & { lineIds: string[] } {
  const lines = state.deliverable?.lines ?? [];
  const linked = lines.filter((l) => l.evidenceLinks.includes(evidenceId));
  const examined = lines.filter((line) => {
    const exam = currentExamination(state, line);
    return !!exam?.evidenceRefs.some((r) => r.evidenceId === evidenceId);
  });
  const evaluation = evaluateExercise(state, ref);
  return {
    lineIds: linked.map((l) => l.id),
    examinations: examined.length,
    review: linked.length > 0 && (state.deliverable?.reviewConfirmations.length ?? 0) > 0,
    completion: evaluation.status === 'completed' && linked.length > 0,
  };
}

export { completionBasis };

// ----- Integridade (persistência, importação de backup) -----

/** Consistência estrutural e referencial. Usada ao carregar e ao importar (MD-CA, RN E14). */
export function checkE14Integrity(state: E14State, ref: Reference): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const uniq = (id: string, label: string) => {
    if (ids.has(id)) problems.push(`${label} com ID duplicado: ${id}`);
    ids.add(id);
  };

  if (state.reflection?.confirmed && state.reflection.text.trim().length === 0) {
    problems.push('Reflexão confirmada sem texto.');
  }

  const activeCount = activeEvidence(state).length;
  if (activeCount > E14_LIMITS.activeEvidence) problems.push('Excesso de evidências ativas.');
  const exampleRefs = new Set<string>();
  for (const evidence of state.evidence) {
    uniq(evidence.id, 'Evidência');
    if (evidence.originKind === 'authorized_example') {
      if (!ref.evidences.some((e) => e.id === evidence.exampleRef)) {
        problems.push(`Evidência referencia exemplo inexistente: ${evidence.exampleRef}`);
      }
      if (evidence.status === 'active') {
        if (exampleRefs.has(evidence.exampleRef)) {
          problems.push(`Evidência de exemplo duplicada: ${evidence.exampleRef}`);
        }
        exampleRefs.add(evidence.exampleRef);
      }
    }
  }

  const deliverable = state.deliverable;
  if (!deliverable) {
    if (state.examinations.length > 0) problems.push('Exames sem entregável.');
    if (state.completion) problems.push('Conclusão sem entregável.');
    return problems;
  }
  uniq(deliverable.id, 'Entregável');

  const exampleIds = new Set<string>();
  for (const line of deliverable.lines) {
    uniq(line.id, 'Linha');
    if (exampleIds.has(line.exampleId)) problems.push(`Fragmento duplicado: ${line.exampleId}`);
    exampleIds.add(line.exampleId);
    const lineIssues = validateLine(
      line,
      state,
      ref,
      line.status === 'registered' ? 'register' : 'draft',
    );
    for (const i of lineIssues.filter((x) => x.severity === 'error')) {
      problems.push(`Linha ${line.exampleId}: ${i.code} (${i.field})`);
    }
  }

  const perLine = new Map<string, number>();
  for (const exam of state.examinations) {
    uniq(exam.id, 'Exame');
    const line = deliverable.lines.find((l) => l.id === exam.lineId);
    if (!line) {
      problems.push(`Exame referencia linha inexistente: ${exam.lineId}`);
      continue;
    }
    if (exam.lineRevision > line.revision) problems.push(`Exame com revisão futura: ${exam.id}`);
    perLine.set(line.id, (perLine.get(line.id) ?? 0) + 1);
    for (const r of exam.evidenceRefs) {
      const evidence = findEvidence(state, r.evidenceId);
      if (!evidence) problems.push(`Exame referencia evidência inexistente: ${r.evidenceId}`);
      else if (r.revision > evidence.revision)
        problems.push(`Exame com revisão futura de evidência`);
    }
    if (exam.conclusionKind !== 'supported_in_example' && exam.followUp.trim().length === 0) {
      problems.push(`Exame sem próximo passo: ${exam.id}`);
    }
  }
  for (const [lineId, count] of perLine) {
    if (count > E14_LIMITS.examinationsPerLine)
      problems.push(`Excesso de exames na linha ${lineId}`);
  }

  const seenItems = new Set<string>();
  for (const c of deliverable.reviewConfirmations) {
    if (seenItems.has(c.itemId)) problems.push(`Confirmação de revisão duplicada: ${c.itemId}`);
    seenItems.add(c.itemId);
  }
  return problems;
}

export function exampleIdsLinkedTo(state: E14State, evidenceId: string): FragmentId[] {
  return (state.deliverable?.lines ?? [])
    .filter((l) => l.evidenceLinks.includes(evidenceId))
    .map((l) => l.exampleId);
}
