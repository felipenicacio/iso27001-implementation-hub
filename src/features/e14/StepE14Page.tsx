import { useState } from 'react';
import { useE14 } from '../../app/e14.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { RelatedContent } from '../../components/Content.tsx';
import { InlineFeedback, StatusLabel } from '../../components/Feedback.tsx';
import { ConfirmDialog, ErrorSummary } from '../../components/Form.tsx';
import { Breadcrumb, PageHeader } from '../../components/PageHeader.tsx';
import { confirmCompletion, reopenCompletion } from '../../domain/e14/commands.ts';
import type { RuleIssue } from '../../domain/e14/rules.ts';
import { formatDateTime, phasePath } from '../../shared/format.ts';
import { routes } from '../../shared/routes.ts';
import {
  CriteriaList,
  LIMIT_NOTICE,
  ProgressIndicator,
  SaveStatusLabel,
  StaleNotices,
  exerciseStatusLabel,
} from './common.tsx';

/** UX04 (WF-05): ficha da etapa E14 com exercício integrado, critérios e conclusão explícita. */
export function StepE14Page() {
  const { content, state, evaluation, reference, run, saveStatus, saveError } = useE14();
  const step = content.step;
  const [issues, setIssues] = useState<RuleIssue[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [reopening, setReopening] = useState(false);

  // Com pendências, a verificação mostra o motivo de cada critério em vez de uma ação inerte.
  const verify = async () => {
    if (evaluation.status === 'ready') {
      setIssues([]);
      setConfirming(true);
      return;
    }
    const result = await run((s, deps) => confirmCompletion(s, reference, deps));
    setIssues(result.ok ? [] : result.error);
  };

  const confirm = async () => {
    setConfirming(false);
    const result = await run((s, deps) => confirmCompletion(s, reference, deps));
    setIssues(result.ok ? [] : result.error);
  };
  const reopen = async () => {
    setReopening(false);
    await run((s) => reopenCompletion(s));
  };

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Jornada', to: routes.journey },
          { label: 'Fase 03', to: phasePath(3) },
          { label: step.id },
        ]}
      />
      <PageHeader title={`${step.id} ${step.title}`} description={step.references} />
      <div className="flex flex-col gap-8">
        <InlineFeedback tone="info" title="Escopo deste protótipo">
          {LIMIT_NOTICE} A conclusão do exercício não conclui a etapa E14 integral nem avalia o
          marco G3 (não avaliado neste protótipo).
        </InlineFeedback>
        <StaleNotices />

        <section aria-labelledby="ficha" className="flex flex-col gap-4">
          <h2 id="ficha" className="type-section-title">
            Ficha da etapa
          </h2>
          <h3 className="type-subsection-title">Atividades</h3>
          <ul className="type-body-reading reading list-disc pl-6">
            {step.activities.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <dl className="type-body-reading reading flex flex-col gap-3">
            <div>
              <dt className="type-label">Entregável</dt>
              <dd>{step.deliverable}</dd>
            </div>
            <div>
              <dt className="type-label">Evidência</dt>
              <dd>{step.evidence}</dd>
            </div>
            <div>
              <dt className="type-label">Critério de conclusão</dt>
              <dd>{step.completionCriteria}</dd>
            </div>
            <div>
              <dt className="type-label">Perspectiva de auditoria</dt>
              <dd>{step.auditPerspective}</dd>
            </div>
            <div>
              <dt className="type-label">Orientação</dt>
              <dd>{step.orientation}</dd>
            </div>
            <div>
              <dt className="type-label">Caminho recomendado</dt>
              <dd>{step.pathway}</dd>
            </div>
          </dl>
          <h3 className="type-subsection-title">Limites do protótipo</h3>
          <ul className="type-body-reading reading list-disc pl-6">
            {step.limits.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="exercicio" className="flex flex-col gap-4">
          <h2 id="exercicio" className="type-section-title">
            {step.exerciseTitle}
          </h2>
          <p className="type-body-reading reading">{step.exerciseSummary}</p>
          <div className="flex flex-wrap items-center gap-3">
            <ProgressIndicator evaluation={evaluation} />
            <StatusLabel>{exerciseStatusLabel(evaluation.status)}</StatusLabel>
          </div>
          <CriteriaList criteria={evaluation.criteria} content={content} />
          <div className="flex flex-wrap gap-3">
            <ButtonLink to={evaluation.next.to}>{evaluation.next.label}</ButtonLink>
            <ButtonLink to={routes.lesson} variant="secondary">
              Aula AC-14
            </ButtonLink>
            <ButtonLink to={routes.lab} variant="secondary">
              Laboratório LAB-14
            </ButtonLink>
            <ButtonLink to={routes.audit} variant="secondary">
              Auditoria AUD-14
            </ButtonLink>
          </div>
        </section>

        <section aria-labelledby="conclusao" className="flex flex-col gap-3">
          <h2 id="conclusao" className="type-section-title">
            Conclusão do exercício
          </h2>
          <ErrorSummary issues={issues} />
          {evaluation.status === 'completed' && state.completion ? (
            <>
              <InlineFeedback tone="info" title="Exercício concluído">
                Confirmado em {formatDateTime(state.completion.confirmedAt)}. A conclusão vale
                somente para o exercício demonstrativo e é reaberta se um registro usado nela mudar.
              </InlineFeedback>
              <div>
                <Button variant="secondary" onClick={() => setReopening(true)}>
                  Reabrir exercício
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="type-body-ui">
                {evaluation.status === 'ready'
                  ? 'Todos os critérios estão atendidos. A conclusão só ocorre com a sua confirmação explícita.'
                  : 'A conclusão fica disponível quando os seis critérios estiverem atendidos.'}
              </p>
              <div>
                <Button onClick={verify}>Verificar e concluir exercício</Button>
              </div>
            </>
          )}
          <SaveStatusLabel status={saveStatus} error={saveError} />
        </section>
      </div>

      <ConfirmDialog
        open={confirming}
        title="Confirmar conclusão do exercício?"
        confirmLabel="Confirmar conclusão"
        onConfirm={confirm}
        onCancel={() => setConfirming(false)}
      >
        <p>
          Você declara ter revisado as linhas, as evidências e os exames sobre as versões atuais. A
          conclusão vale apenas para este exercício demonstrativo.
        </p>
      </ConfirmDialog>
      <ConfirmDialog
        open={reopening}
        title="Reabrir o exercício?"
        confirmLabel="Reabrir exercício"
        onConfirm={reopen}
        onCancel={() => setReopening(false)}
      >
        <p>O progresso volta a 0 de 1. Seus registros são mantidos.</p>
      </ConfirmDialog>

      <RelatedContent
        items={[
          { label: content.lesson.title, to: routes.lesson, kind: 'Academia' },
          ...content.explorer.map((e) => ({
            label: `${e.reference} ${e.title}`,
            to: routes.explorerEntry(e.slug),
            kind: 'Explorador',
          })),
          { label: content.library.title, to: routes.libraryResource, kind: 'Biblioteca' },
        ]}
      />
    </>
  );
}
