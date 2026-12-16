import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useE14 } from '../../app/e14.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { RelatedContent } from '../../components/Content.tsx';
import { InlineFeedback, StatusLabel } from '../../components/Feedback.tsx';
import { ErrorSummary, RadioGroup, TextArea, fieldError } from '../../components/Form.tsx';
import { Breadcrumb, PageHeader } from '../../components/PageHeader.tsx';
import { recordExamination } from '../../domain/e14/commands.ts';
import {
  currentExamination,
  describeLine,
  examinationStaleness,
  examinationsFor,
  exampleOf,
  findEvidence,
  questionsFor,
} from '../../domain/e14/rules.ts';
import type { RuleIssue } from '../../domain/e14/rules.ts';
import { E14_LIMITS } from '../../domain/e14/schema.ts';
import type { ConclusionKind } from '../../domain/e14/schema.ts';
import type { QuestionId } from '../../domain/content/schema.ts';
import { formatDateTime } from '../../shared/format.ts';
import { routes } from '../../shared/routes.ts';
import { NotFoundPage } from '../support/NotFoundPage.tsx';
import {
  ANSWER_LABELS,
  CONCLUSION_LABELS,
  IMPLEMENTATION_LABELS,
  INCLUSION_LABELS,
  LIMIT_NOTICE,
  NECESSITY_LABELS,
  SaveStatusLabel,
  StaleNotices,
} from './common.tsx';

const AUDIT_LIMIT =
  'Exame documental educacional: não classifica não conformidades, não emite decisão de certificação e não substitui uma auditoria de terceira parte.';

export function AuditPage() {
  const { content, state, reference } = useE14();
  const audit = content.audit;
  const lines = state.deliverable?.lines ?? [];
  return (
    <>
      <Breadcrumb
        items={[{ label: 'Auditoria e Certificação', to: routes.audits }, { label: audit.id }]}
      />
      <PageHeader title={`${audit.id} ${audit.title}`} description={audit.objective} />
      <div className="flex flex-col gap-8">
        <InlineFeedback tone="info">
          {AUDIT_LIMIT} {LIMIT_NOTICE}
        </InlineFeedback>
        <StaleNotices />

        <section aria-labelledby="linhas-exame">
          <h2 id="linhas-exame" className="type-section-title mb-3">
            Linhas para examinar
          </h2>
          {lines.filter((l) => l.status === 'registered').length === 0 ? (
            <InlineFeedback tone="info" title="Nenhuma linha registrada">
              Registre as linhas da SoA no Laboratório para examiná-las aqui.{' '}
              <Link to={routes.lab} className="link">
                Ir ao Laboratório
              </Link>
            </InlineFeedback>
          ) : (
            <ul className="divide-y divide-line rounded-panel border border-line bg-surface">
              {lines
                .filter((l) => l.status === 'registered')
                .map((line) => {
                  const exam = currentExamination(state, line);
                  const label = describeLine(line.exampleId, reference)?.label ?? line.exampleId;
                  const hadExam = examinationsFor(state, line.id).length > 0;
                  return (
                    <li
                      key={line.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div>
                        <p className="type-label">{label}</p>
                        <p className="type-meta text-fg-muted">
                          {exam
                            ? `Exame atual: ${CONCLUSION_LABELS[exam.conclusionKind]}`
                            : hadExam
                              ? 'Exame desatualizado'
                              : 'Sem exame'}
                        </p>
                      </div>
                      <Link to={routes.auditLine(line.exampleId)} className="link">
                        {exam ? 'Ver exame' : 'Examinar linha'}
                        <span className="sr-only">: {label}</span>
                      </Link>
                    </li>
                  );
                })}
            </ul>
          )}
        </section>

        <section aria-labelledby="perguntas">
          <h2 id="perguntas" className="type-section-title mb-3">
            Questões do exame
          </h2>
          <ul className="flex flex-col gap-3">
            {audit.questions.map((q) => (
              <li key={q.id} className="rounded-panel border border-line bg-surface p-4">
                <p className="type-label">
                  {q.id}: {q.text}
                </p>
                <p className="type-body-ui mt-1 text-fg-muted">{q.guide}</p>
              </li>
            ))}
          </ul>
          <p className="type-body-reading reading mt-3">{audit.conclusionGuide}</p>
        </section>
      </div>
      <RelatedContent
        items={[
          { label: 'Etapa E14: Elaborar SoA', to: routes.e14, kind: 'Jornada' },
          { label: content.lab.title, to: routes.lab, kind: 'Laboratório' },
          { label: content.library.title, to: routes.libraryResource, kind: 'Biblioteca' },
        ]}
      />
    </>
  );
}

export function AuditLinePage() {
  const { exampleId } = useParams();
  const { content, state, reference, run, saveStatus, saveError } = useE14();
  const line = state.deliverable?.lines.find((l) => l.exampleId === exampleId);
  const [answers, setAnswers] = useState<
    Partial<Record<QuestionId, 'sufficient' | 'insufficient'>>
  >({});
  const [conclusion, setConclusion] = useState<ConclusionKind | null>(null);
  const [rationale, setRationale] = useState('');
  const [limitations, setLimitations] = useState('');
  const [followUp, setFollowUp] = useState('');
  const [issues, setIssues] = useState<RuleIssue[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const fragment = content.fragments.find((f) => f.id === exampleId);
  if (!fragment) return <NotFoundPage />;
  if (!line || line.status !== 'registered') {
    return (
      <>
        <Breadcrumb
          items={[
            { label: 'Auditoria e Certificação', to: routes.audits },
            { label: content.audit.id, to: routes.audit },
            { label: fragment.id },
          ]}
        />
        <PageHeader title={`Exame de ${fragment.id}`} />
        <InlineFeedback tone="warning" title="Linha não registrada">
          Registre esta linha no Laboratório antes de examiná-la.{' '}
          <Link to={routes.labLine(fragment.id)} className="link">
            Abrir a linha
          </Link>
        </InlineFeedback>
      </>
    );
  }

  const label = describeLine(line.exampleId, reference)?.label ?? line.exampleId;
  const questions = questionsFor(line, reference);
  const exam = currentExamination(state, line);
  const history = examinationsFor(state, line.id);
  const linkedEvidence = line.evidenceLinks.flatMap((id) => {
    const e = findEvidence(state, id);
    return e && e.status === 'active' ? [e] : [];
  });

  const submit = async () => {
    setMessage(null);
    const result = await run((s, deps) =>
      recordExamination(
        s,
        {
          lineId: line.id,
          reviewItems: questions.flatMap((q) => {
            const a = answers[q.id];
            return a ? [{ questionId: q.id, answer: a }] : [];
          }),
          conclusionKind: conclusion ?? 'insufficient_information',
          rationale,
          limitations,
          followUp,
        },
        reference,
        deps,
      ),
    );
    if (result.ok) {
      setIssues([]);
      setMessage('Exame registrado sobre a revisão atual da linha.');
    } else setIssues(result.error);
  };

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Auditoria e Certificação', to: routes.audits },
          { label: content.audit.id, to: routes.audit },
          { label: line.exampleId },
        ]}
      />
      <PageHeader title={`Exame de ${label}`} description={AUDIT_LIMIT} />
      <div className="flex flex-col gap-8">
        <StaleNotices />

        <section aria-labelledby="registro" className="flex flex-col gap-2">
          <h2 id="registro" className="type-section-title">
            Registro examinado (revisão {line.revision})
          </h2>
          <dl className="type-body-ui grid gap-x-4 gap-y-1 sm:grid-cols-[14rem_1fr]">
            <dt className="type-label">Necessidade</dt>
            <dd>
              {NECESSITY_LABELS[line.necessityState]}. {line.necessityRationale}
            </dd>
            <dt className="type-label">Conclusão na SoA</dt>
            <dd>
              {line.inclusionState ? INCLUSION_LABELS[line.inclusionState] : '—'}.{' '}
              {line.inclusionRationale}
            </dd>
            {line.inclusionState === 'included' ? (
              <>
                <dt className="type-label">Implementação declarada</dt>
                <dd>
                  {line.declaredImplementationState
                    ? IMPLEMENTATION_LABELS[line.declaredImplementationState]
                    : 'Sem estado'}
                  . {line.declarationRationale}
                </dd>
              </>
            ) : null}
          </dl>
          <h3 className="type-subsection-title mt-2">Evidências vinculadas</h3>
          {linkedEvidence.length === 0 ? (
            <p className="type-body-ui">Nenhuma evidência vinculada.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {linkedEvidence.map((e) => {
                const ex = exampleOf(e, reference);
                return (
                  <li key={e.id} className="rounded-panel border border-line bg-surface p-3">
                    <p className="type-label">
                      {e.originKind === 'synthetic_record' ? e.title : `${ex?.id} ${ex?.title}`}
                    </p>
                    <p className="type-body-ui">
                      {e.originKind === 'synthetic_record' ? e.description : ex?.content}
                    </p>
                    <p className="type-meta text-fg-muted">
                      Limitação:{' '}
                      {e.originKind === 'synthetic_record'
                        ? e.contextAndLimitation
                        : ex?.limitation}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="exame" className="flex flex-col gap-4">
          <h2 id="exame" className="type-section-title">
            {exam ? 'Novo exame sobre esta revisão' : 'Registrar exame documental'}
          </h2>
          <ErrorSummary issues={issues} />
          {message ? <InlineFeedback tone="info">{message}</InlineFeedback> : null}
          {questions.map((q) => (
            <RadioGroup
              key={q.id}
              legend={`${q.id}: ${q.text}`}
              hint={q.guide}
              name={q.id}
              value={answers[q.id] ?? null}
              options={[
                { value: 'sufficient', label: ANSWER_LABELS.sufficient },
                { value: 'insufficient', label: ANSWER_LABELS.insufficient },
              ]}
              onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
              error={fieldError(issues, `question-${q.id}`)}
            />
          ))}
          <RadioGroup
            legend="Conclusão do exame"
            hint={content.audit.conclusionGuide}
            name="conclusao"
            value={conclusion}
            options={(Object.keys(CONCLUSION_LABELS) as ConclusionKind[]).map((value) => ({
              value,
              label: CONCLUSION_LABELS[value],
            }))}
            onChange={setConclusion}
            error={fieldError(issues, 'conclusionKind')}
          />
          <TextArea
            label="Justificativa da conclusão"
            value={rationale}
            maxLength={E14_LIMITS.rationale}
            onChange={(e) => setRationale(e.target.value)}
            error={fieldError(issues, 'rationale')}
          />
          <TextArea
            label="Limitações da análise"
            value={limitations}
            maxLength={E14_LIMITS.rationale}
            onChange={(e) => setLimitations(e.target.value)}
            error={fieldError(issues, 'limitations')}
          />
          <TextArea
            label="Próximo passo ou ajuste necessário"
            hint="Obrigatório quando a conclusão não for sustentada."
            value={followUp}
            maxLength={E14_LIMITS.rationale}
            onChange={(e) => setFollowUp(e.target.value)}
            error={fieldError(issues, 'followUp')}
          />
          <div className="flex flex-wrap gap-3">
            <Button onClick={submit}>Registrar exame</Button>
            <ButtonLink to={routes.labLine(line.exampleId)} variant="secondary">
              Voltar à linha
            </ButtonLink>
          </div>
          <SaveStatusLabel status={saveStatus} error={saveError} />
        </section>

        {history.length > 0 ? (
          <section aria-labelledby="historico">
            <h2 id="historico" className="type-section-title mb-3">
              Exames registrados
            </h2>
            <ul className="flex flex-col gap-3">
              {history.map((h) => {
                const stale = examinationStaleness(h, state);
                return (
                  <li key={h.id} className="rounded-panel border border-line bg-surface p-4">
                    <p className="type-label flex flex-wrap items-center gap-2">
                      {CONCLUSION_LABELS[h.conclusionKind]}
                      <StatusLabel>{stale ? 'Desatualizado' : 'Atual'}</StatusLabel>
                    </p>
                    <p className="type-meta text-fg-muted">
                      {formatDateTime(h.examinedAt)} · revisão {h.lineRevision} da linha
                    </p>
                    <p className="type-body-ui mt-1">{h.rationale}</p>
                    <p className="type-body-ui text-fg-muted">Limitações: {h.limitations}</p>
                    {h.followUp ? (
                      <p className="type-body-ui">Próximo passo: {h.followUp}</p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </div>
    </>
  );
}
