import { CheckCircle2, Circle, Loader2, TriangleAlert } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useE14 } from '../../app/e14.tsx';
import type { SaveStatus } from '../../app/e14.tsx';
import { InlineFeedback } from '../../components/Feedback.tsx';
import type { CriterionStatus, ExerciseEvaluation } from '../../domain/e14/rules.ts';
import type { E14Content } from '../../domain/content/schema.ts';
import type {
  ConclusionKind,
  ImplementationState,
  InclusionState,
  NecessityState,
  NeedBasis,
} from '../../domain/e14/schema.ts';

export const NECESSITY_LABELS: Record<NecessityState, string> = {
  necessary: 'Necessário',
  not_necessary: 'Não necessário',
  undecided: 'Ainda não decidido',
};
export const NEED_BASIS_LABELS: Record<NeedBasis, string> = {
  risk: 'Tratamento de risco',
  obligation: 'Obrigação legal, regulatória ou contratual',
  reasoned_context: 'Contexto justificado',
};
export const INCLUSION_LABELS: Record<InclusionState, string> = {
  included: 'Incluído na SoA',
  excluded: 'Excluído da SoA',
};
export const IMPLEMENTATION_LABELS: Record<ImplementationState, string> = {
  planned: 'Planejado',
  not_implemented: 'Não implementado',
  partially_implemented: 'Parcialmente implementado',
  implemented: 'Implementado',
  unknown: 'Desconhecido',
};
export const CONCLUSION_LABELS: Record<ConclusionKind, string> = {
  supported_in_example: 'Sustentada no exemplo analisado',
  insufficient_information: 'Informação insuficiente',
  inconsistent_declaration: 'Declaração inconsistente',
};
export const ANSWER_LABELS = { sufficient: 'Suficiente', insufficient: 'Insuficiente' } as const;

export function SaveStatusLabel({
  status,
  error,
  dirty = false,
}: {
  status: SaveStatus;
  error: string | null;
  /** Há alterações no formulário que ainda não foram salvas neste navegador. */
  dirty?: boolean;
}) {
  useUnsavedWarning(dirty);
  const text = dirty
    ? 'Alterações ainda não salvas.'
    : status === 'saving'
      ? 'Salvando neste navegador…'
      : status === 'saved'
        ? 'Salvo neste navegador.'
        : status === 'error'
          ? (error ?? 'Não foi possível salvar.')
          : 'As alterações são salvas neste navegador ao confirmar cada ação.';
  const Icon =
    status === 'saving'
      ? Loader2
      : status === 'error'
        ? TriangleAlert
        : status === 'saved'
          ? CheckCircle2
          : Circle;
  return (
    <p role="status" className="type-meta flex items-center gap-2 text-fg-muted">
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      <span>{text}</span>
    </p>
  );
}

/** Avisa ao fechar ou recarregar a aba com alterações não salvas (navegação interna mantém o formulário). */
function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);
}

export function ProgressIndicator({ evaluation }: { evaluation: ExerciseEvaluation }) {
  const { done, total } = evaluation.progress;
  return (
    <p className="type-body-ui">
      <span className="type-label">Exercício E14:</span> {done} de {total}
    </p>
  );
}

const STATUS_LABEL: Record<ExerciseEvaluation['status'], string> = {
  not_started: 'Não iniciado',
  in_progress: 'Em andamento',
  ready: 'Pronto para confirmar',
  completed: 'Concluído (exercício demonstrativo)',
};
export const exerciseStatusLabel = (s: ExerciseEvaluation['status']): string => STATUS_LABEL[s];

/** DS-12: lista de critérios com estado textual e ação de correção (nunca só cor). */
export function CriteriaList({
  criteria,
  content,
}: {
  criteria: CriterionStatus[];
  content: E14Content;
}) {
  return (
    <ul className="divide-y divide-line rounded-panel border border-line bg-surface">
      {criteria.map((criterion) => {
        const info = content.criteria.find((c) => c.id === criterion.id);
        return (
          <li key={criterion.id} className="flex flex-col gap-1 px-4 py-3">
            <p className="type-label flex flex-wrap items-center gap-2">
              {criterion.met ? (
                <CheckCircle2 aria-hidden="true" className="size-4 text-success" />
              ) : (
                <Circle aria-hidden="true" className="size-4 text-fg-muted" />
              )}
              <span>
                {criterion.id}: {info?.label}
              </span>
              <span className="type-meta text-fg-muted">
                {criterion.met ? 'Atendido' : 'Pendente'}
              </span>
            </p>
            <p className="type-body-ui text-fg-muted">{info?.description}</p>
            {criterion.reasons.map((reason, i) => (
              <p key={i} className="type-body-ui">
                {reason.to ? (
                  <Link to={reason.to} className="link">
                    {reason.text}
                  </Link>
                ) : (
                  reason.text
                )}
              </p>
            ))}
          </li>
        );
      })}
    </ul>
  );
}

/** Avisos de registros desatualizados (V-E14-13) e de conclusão reaberta. */
export function StaleNotices() {
  const { evaluation } = useE14();
  return (
    <>
      {evaluation.reopened ? (
        <InlineFeedback tone="warning" title="Conclusão reaberta">
          Um registro usado na conclusão mudou. Revise os critérios pendentes e confirme novamente.
        </InlineFeedback>
      ) : null}
      {evaluation.staleNotices.map((notice) => (
        <InlineFeedback key={notice.lineId} tone="warning" title="Exame desatualizado">
          {notice.message}{' '}
          <Link to={notice.to} className="link">
            Examinar novamente
          </Link>
        </InlineFeedback>
      ))}
    </>
  );
}

export const LIMIT_NOTICE =
  'Exercício demonstrativo com dados fictícios. Não representa uma SoA real, uma decisão de certificação nem a avaliação da etapa E14 completa.';
