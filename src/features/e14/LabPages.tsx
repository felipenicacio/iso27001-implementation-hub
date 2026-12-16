import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useE14 } from '../../app/e14.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { RelatedContent } from '../../components/Content.tsx';
import { InlineFeedback, StatusLabel } from '../../components/Feedback.tsx';
import {
  CheckboxField,
  ConfirmDialog,
  ErrorSummary,
  RadioGroup,
  SelectField,
  TextArea,
  TextField,
  fieldError,
} from '../../components/Form.tsx';
import { Breadcrumb, PageHeader } from '../../components/PageHeader.tsx';
import {
  blankLineInput,
  confirmReview,
  createEvidence,
  lineToInput,
  removeEvidence,
  removeLine,
  saveLine,
  updateEvidence,
} from '../../domain/e14/commands.ts';
import type { LineInput } from '../../domain/e14/commands.ts';
import {
  dependentsOfEvidence,
  dependentsOfLine,
  describeLine,
  exampleOf,
  reviewConfirmedCurrent,
  validateLine,
} from '../../domain/e14/rules.ts';
import type { RuleIssue } from '../../domain/e14/rules.ts';
import { E14_LIMITS } from '../../domain/e14/schema.ts';
import type { Evidence, ImplementationState, NeedBasis, SoALine } from '../../domain/e14/schema.ts';
import type { FragmentId, ReviewItemId } from '../../domain/content/schema.ts';
import { routes } from '../../shared/routes.ts';
import { NotFoundPage } from '../support/NotFoundPage.tsx';
import {
  CriteriaList,
  IMPLEMENTATION_LABELS,
  INCLUSION_LABELS,
  LIMIT_NOTICE,
  NECESSITY_LABELS,
  NEED_BASIS_LABELS,
  SaveStatusLabel,
  StaleNotices,
} from './common.tsx';

const opts = <T extends string>(labels: Record<T, string>, omit: T[] = []) =>
  (Object.keys(labels) as T[])
    .filter((k) => !omit.includes(k))
    .map((value) => ({ value, label: labels[value] }));

function useEvidenceTitle() {
  const { reference } = useE14();
  return (e: Evidence): string => {
    if (e.originKind === 'synthetic_record') return e.title;
    const ex = exampleOf(e, reference);
    return ex ? `${ex.id} ${ex.title}` : e.exampleRef;
  };
}

export function LabPage() {
  const { ready } = useE14();
  return ready ? (
    <LabContent />
  ) : (
    <p className="type-meta text-fg-muted">Carregando dados locais…</p>
  );
}

function LabContent() {
  const { content, state, evaluation, reference, run, saveStatus, saveError } = useE14();
  const evidenceTitle = useEvidenceTitle();
  const lines = state.deliverable?.lines ?? [];
  const [issues, setIssues] = useState<RuleIssue[]>([]);
  const [checked, setChecked] = useState<Set<ReviewItemId>>(
    () =>
      new Set(
        content.reviewChecklist.filter((i) => reviewConfirmedCurrent(state, i.id)).map((i) => i.id),
      ),
  );
  const active = state.evidence.filter((e) => e.status === 'active');

  const submitReview = async () => {
    const result = await run((s, deps) => confirmReview(s, [...checked], reference, deps));
    setIssues(result.ok ? [] : result.error);
  };

  return (
    <>
      <Breadcrumb
        items={[{ label: 'Laboratório Prático', to: routes.labs }, { label: content.lab.id }]}
      />
      <PageHeader
        title={`${content.lab.id} ${content.lab.title}`}
        description={content.lab.instruction}
      />
      <div className="flex flex-col gap-8">
        <InlineFeedback tone="info">{LIMIT_NOTICE}</InlineFeedback>
        <StaleNotices />

        <section aria-labelledby="linhas">
          <h2 id="linhas" className="type-section-title mb-3">
            Linhas da SoA ilustrativa
          </h2>
          <p className="type-body-ui mb-3 text-fg-muted">
            Os fragmentos EX14-01 e EX14-02 são obrigatórios e independentes. EX14-03 é um controle
            adicional opcional. Cada linha é registrada separadamente.
          </p>
          <ul className="divide-y divide-line rounded-panel border border-line bg-surface">
            {content.fragments.map((fragment) => {
              const line = lines.find((l) => l.exampleId === fragment.id);
              return (
                <li
                  key={fragment.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div>
                    <p className="type-label">
                      {fragment.id}: {fragment.referenceLabel} {fragment.shortTitle}
                    </p>
                    <p className="type-meta text-fg-muted">
                      {fragment.optional ? 'Opcional' : 'Obrigatória'} ·{' '}
                      {line
                        ? line.status === 'registered'
                          ? 'Registrada'
                          : 'Rascunho'
                        : 'Não iniciada'}
                    </p>
                  </div>
                  <Link to={routes.labLine(fragment.id)} className="link">
                    {line ? 'Abrir linha' : 'Iniciar linha'}
                    <span className="sr-only">: {fragment.id}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="evidencias">
          <h2 id="evidencias" className="type-section-title mb-3">
            Evidências do exercício
          </h2>
          <p className="type-body-ui mb-3">
            {active.length === 0
              ? 'Nenhuma evidência registrada.'
              : `${active.length} evidência(s) ativa(s): ${active.map(evidenceTitle).join('; ')}.`}
          </p>
          <ButtonLink to={routes.labEvidence} variant="secondary">
            Gerenciar evidências
          </ButtonLink>
        </section>

        <section aria-labelledby="revisao" className="flex flex-col gap-3">
          <h2 id="revisao" className="type-section-title">
            Revisão do entregável
          </h2>
          <p className="type-body-ui text-fg-muted">
            Autoavaliação sobre a versão atual das linhas e das evidências. Qualquer alteração
            posterior reabre a confirmação.
          </p>
          <ErrorSummary issues={issues} />
          <fieldset className="flex flex-col">
            <legend className="sr-only">Itens da revisão</legend>
            {content.reviewChecklist.map((item) => (
              <CheckboxField
                key={item.id}
                label={`${item.id}: ${item.text}`}
                checked={checked.has(item.id)}
                onChange={(on) =>
                  setChecked((prev) => {
                    const next = new Set(prev);
                    if (on) next.add(item.id);
                    else next.delete(item.id);
                    return next;
                  })
                }
              />
            ))}
          </fieldset>
          <div>
            <Button onClick={submitReview}>Confirmar revisão</Button>
          </div>
          <SaveStatusLabel status={saveStatus} error={saveError} />
        </section>

        <section aria-labelledby="criterios">
          <h2 id="criterios" className="type-section-title mb-3">
            Critérios de conclusão do exercício
          </h2>
          <CriteriaList criteria={evaluation.criteria} content={content} />
          <div className="mt-4">
            <ButtonLink to={routes.e14} variant="secondary">
              Ir à etapa E14 para concluir
            </ButtonLink>
          </div>
        </section>
      </div>
      <RelatedContent
        items={[
          { label: 'Etapa E14: Elaborar SoA', to: routes.e14, kind: 'Jornada' },
          { label: content.lesson.title, to: routes.lesson, kind: 'Academia' },
          ...content.explorer.map((e) => ({
            label: `${e.reference} ${e.title}`,
            to: routes.explorerEntry(e.slug),
            kind: 'Explorador',
          })),
          { label: content.library.title, to: routes.libraryResource, kind: 'Biblioteca' },
          { label: content.audit.title, to: routes.audit, kind: 'Auditoria' },
        ]}
      />
    </>
  );
}

export function LabLinePage() {
  const { ready, content } = useE14();
  const { exampleId } = useParams();
  if (!content.fragments.some((f) => f.id === exampleId)) return <NotFoundPage />;
  return ready ? (
    <LabLineContent key={exampleId} />
  ) : (
    <p className="type-meta text-fg-muted">Carregando dados locais…</p>
  );
}

function LabLineContent() {
  const { exampleId } = useParams();
  const e14 = useE14();
  const { content, state, reference, run, saveStatus, saveError } = e14;
  const evidenceTitle = useEvidenceTitle();
  const fragment = content.fragments.find((f) => f.id === exampleId);
  const existing = state.deliverable?.lines.find((l) => l.exampleId === exampleId);
  const [form, setForm] = useState<LineInput>(() =>
    existing ? lineToInput(existing) : blankLineInput((exampleId ?? 'EX14-01') as FragmentId),
  );
  const [issues, setIssues] = useState<RuleIssue[]>([]);
  const [pending, setPending] = useState<'register' | 'draft' | null>(null);
  const [removing, setRemoving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const candidates = useMemo(
    () =>
      state.evidence.filter((e) => {
        if (e.status !== 'active') return false;
        const ex = exampleOf(e, reference);
        return !ex || ex.fragmentId === null || ex.fragmentId === exampleId;
      }),
    [state.evidence, reference, exampleId],
  );

  if (!fragment) return <NotFoundPage />;
  const description = describeLine(fragment.id, reference);
  const set = <K extends keyof LineInput>(key: K, value: LineInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  // Prévia dos avisos para a pessoa antes de registrar (V-E14-10 é aviso).
  const warnings = validateLine(previewLine(form, existing), state, reference, 'register').filter(
    (i) => i.severity === 'warning',
  );

  const impact = existing ? dependentsOfLine(state, existing.id, reference) : null;
  const hasImpact = !!impact && (impact.examinations > 0 || impact.review || impact.completion);

  const doSave = async (mode: 'register' | 'draft') => {
    setPending(null);
    setMessage(null);
    const result = await run((s, deps) => saveLine(s, form, mode, reference, deps));
    if (result.ok) {
      setIssues([]);
      setMessage(mode === 'register' ? 'Linha registrada.' : 'Rascunho salvo.');
    } else {
      setIssues(result.error);
    }
  };
  const requestSave = (mode: 'register' | 'draft') => {
    if (hasImpact && existing && JSON.stringify(lineToInput(existing)) !== JSON.stringify(form)) {
      setPending(mode);
    } else void doSave(mode);
  };
  const doRemove = async () => {
    setRemoving(false);
    if (!existing) return;
    const result = await run((s, deps) => removeLine(s, existing.id, deps));
    if (result.ok) {
      setForm(blankLineInput(fragment.id));
      setIssues([]);
      setMessage('Linha removida.');
    } else setIssues(result.error);
  };

  const baseline = existing ? lineToInput(existing) : blankLineInput(fragment.id);
  const dirty = JSON.stringify(baseline) !== JSON.stringify(form);
  const included = form.inclusionState === 'included';
  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Laboratório Prático', to: routes.labs },
          { label: content.lab.id, to: routes.lab },
          { label: fragment.id },
        ]}
      />
      <PageHeader
        title={`${fragment.id}: ${description?.label ?? fragment.shortTitle}`}
        description={
          fragment.optional ? 'Controle adicional opcional.' : 'Linha obrigatória do exercício.'
        }
      />
      <div className="flex flex-col gap-6">
        <InlineFeedback tone="info" title="Fragmento de decisão (fictício)">
          {fragment.text}
        </InlineFeedback>
        <ErrorSummary issues={issues} />
        {message ? <InlineFeedback tone="info">{message}</InlineFeedback> : null}
        {warnings.map((w) => (
          <InlineFeedback key={w.code} tone="warning" title={w.code}>
            {w.message}
          </InlineFeedback>
        ))}

        <section aria-labelledby="necessidade" className="flex flex-col gap-4">
          <h2 id="necessidade" className="type-section-title">
            Necessidade
          </h2>
          {fragment.originKind === 'additional' ? (
            <TextField
              label="Título autoral do controle adicional"
              value={form.customControlTitle}
              maxLength={E14_LIMITS.customControlTitle}
              onChange={(e) => set('customControlTitle', e.target.value)}
              error={fieldError(issues, 'customControlTitle')}
            />
          ) : null}
          <RadioGroup
            legend="Necessidade do controle"
            name="necessidade"
            value={form.necessityState === 'undecided' ? null : form.necessityState}
            options={opts(NECESSITY_LABELS, ['undecided'])}
            onChange={(v) => set('necessityState', v)}
            error={fieldError(issues, 'necessityState')}
          />
          <SelectField
            label="Tipo de motivo da necessidade"
            value={form.needBasis ?? ''}
            options={opts(NEED_BASIS_LABELS)}
            onChange={(e) => set('needBasis', (e.target.value || null) as NeedBasis | null)}
            error={fieldError(issues, 'needBasis')}
          />
          <TextArea
            label="Justificativa da necessidade"
            hint="Relacione a decisão ao motivo apresentado no fragmento."
            value={form.necessityRationale}
            maxLength={E14_LIMITS.rationale}
            onChange={(e) => set('necessityRationale', e.target.value)}
            error={fieldError(issues, 'necessityRationale')}
          />
        </section>

        <section aria-labelledby="inclusao" className="flex flex-col gap-4">
          <h2 id="inclusao" className="type-section-title">
            Inclusão ou exclusão
          </h2>
          <RadioGroup
            legend="Conclusão na SoA"
            name="inclusao"
            value={form.inclusionState}
            options={opts(INCLUSION_LABELS)}
            onChange={(v) => {
              set('inclusionState', v);
              if (v === 'excluded') {
                setForm((f) => ({
                  ...f,
                  inclusionState: v,
                  declaredImplementationState: null,
                  declarationRationale: '',
                  evidenceLinks: [],
                }));
              }
            }}
            error={fieldError(issues, 'inclusionState')}
          />
          <TextArea
            label="Justificativa da inclusão ou exclusão"
            value={form.inclusionRationale}
            maxLength={E14_LIMITS.rationale}
            onChange={(e) => set('inclusionRationale', e.target.value)}
            error={fieldError(issues, 'inclusionRationale')}
          />
        </section>

        {included ? (
          <section aria-labelledby="implementacao" className="flex flex-col gap-4">
            <h2 id="implementacao" className="type-section-title">
              Implementação declarada
            </h2>
            <SelectField
              label="Estado declarado de implementação"
              value={form.declaredImplementationState ?? ''}
              options={opts(IMPLEMENTATION_LABELS, ['unknown'])}
              onChange={(e) =>
                set(
                  'declaredImplementationState',
                  (e.target.value || null) as ImplementationState | null,
                )
              }
              error={fieldError(issues, 'declaredImplementationState')}
            />
            <TextArea
              label="Justificativa da declaração"
              value={form.declarationRationale}
              maxLength={E14_LIMITS.rationale}
              onChange={(e) => set('declarationRationale', e.target.value)}
              error={fieldError(issues, 'declarationRationale')}
            />
            <fieldset className="flex flex-col">
              <legend className="type-label">Evidências vinculadas</legend>
              <p className="type-meta mb-1 text-fg-muted">
                Até {E14_LIMITS.linksPerLine} vínculos. Apenas evidências ativas do exercício.
              </p>
              {candidates.length === 0 ? (
                <p className="type-body-ui">
                  Nenhuma evidência disponível.{' '}
                  <Link to={routes.labEvidence} className="link">
                    Adicionar evidências
                  </Link>
                </p>
              ) : (
                candidates.map((e) => (
                  <CheckboxField
                    key={e.id}
                    label={evidenceTitle(e)}
                    checked={form.evidenceLinks.includes(e.id)}
                    onChange={(on) =>
                      set(
                        'evidenceLinks',
                        on
                          ? [...form.evidenceLinks, e.id]
                          : form.evidenceLinks.filter((id) => id !== e.id),
                      )
                    }
                  />
                ))
              )}
              {fieldError(issues, 'evidenceLinks') ? (
                <p className="type-body-ui text-error">
                  <span className="sr-only">Erro: </span>
                  {fieldError(issues, 'evidenceLinks')}
                </p>
              ) : null}
            </fieldset>
          </section>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => requestSave('draft')}>
            Salvar rascunho
          </Button>
          <Button onClick={() => requestSave('register')}>Registrar linha</Button>
          {existing ? (
            <Button variant="quiet" onClick={() => setRemoving(true)}>
              Remover linha
            </Button>
          ) : null}
        </div>
        <SaveStatusLabel status={saveStatus} error={saveError} dirty={dirty} />
        {existing ? (
          <p className="type-meta text-fg-muted">
            <StatusLabel>
              {existing.status === 'registered' ? 'Registrada' : 'Rascunho'}
            </StatusLabel>{' '}
            Revisão {existing.revision}
          </p>
        ) : null}
      </div>

      <ConfirmDialog
        open={pending !== null}
        title="Esta alteração afeta registros já feitos"
        confirmLabel="Confirmar alteração"
        onConfirm={() => pending && void doSave(pending)}
        onCancel={() => setPending(null)}
      >
        <p>Alterar esta linha torna desatualizados os resultados que dependem dela:</p>
        <ul className="list-disc pl-5">
          {impact && impact.examinations > 0 ? <li>O exame desta linha em AUD-14.</li> : null}
          {impact?.review ? <li>A confirmação da revisão do entregável.</li> : null}
          {impact?.completion ? <li>A conclusão do exercício.</li> : null}
        </ul>
        <p>Você poderá revisar e confirmar novamente depois.</p>
      </ConfirmDialog>
      <ConfirmDialog
        open={removing}
        title="Remover esta linha?"
        confirmLabel="Remover linha"
        onConfirm={doRemove}
        onCancel={() => setRemoving(false)}
      >
        <p>
          A linha e os exames dela serão removidos deste navegador. A ação não pode ser desfeita.
        </p>
      </ConfirmDialog>
    </>
  );
}

function previewLine(form: LineInput, existing: SoALine | undefined): SoALine {
  return {
    id: existing?.id ?? '00000000-0000-4000-8000-000000000000',
    revision: existing?.revision ?? 1,
    status: existing?.status ?? 'draft',
    updatedAt: existing?.updatedAt ?? '2026-01-01T00:00:00.000Z',
    ...form,
  };
}

export function LabEvidencePage() {
  const { content, state, reference, run, saveStatus, saveError } = useE14();
  const evidenceTitle = useEvidenceTitle();
  const [issues, setIssues] = useState<RuleIssue[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [synthetic, setSynthetic] = useState({
    title: '',
    description: '',
    contextAndLimitation: '',
  });
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const active = state.evidence.filter((e) => e.status === 'active');
  const activeRefs = new Set(
    active.flatMap((e) => (e.originKind === 'authorized_example' ? [e.exampleRef] : [])),
  );

  const finish = (ok: boolean, okMessage: string, errors: RuleIssue[] = []) => {
    setIssues(ok ? [] : errors);
    setMessage(ok ? okMessage : null);
  };

  const addExample = async (exampleRef: (typeof content.evidences)[number]['id']) => {
    const r = await run((s, deps) =>
      createEvidence(s, { originKind: 'authorized_example', exampleRef }, reference, deps),
    );
    finish(r.ok, 'Evidência adicionada ao exercício.', r.ok ? [] : r.error);
  };
  const addSynthetic = async () => {
    const r = await run((s, deps) =>
      createEvidence(s, { originKind: 'synthetic_record', ...synthetic }, reference, deps),
    );
    if (r.ok) setSynthetic({ title: '', description: '', contextAndLimitation: '' });
    finish(r.ok, 'Registro sintético adicionado.', r.ok ? [] : r.error);
  };
  const saveNote = async (id: string) => {
    const r = await run((s, deps) =>
      updateEvidence(s, id, { analysisNote: notes[id] ?? '' }, deps),
    );
    finish(r.ok, 'Anotação salva.', r.ok ? [] : r.error);
  };
  const confirmRemove = async () => {
    const id = removeId;
    setRemoveId(null);
    if (!id) return;
    const r = await run((s, deps) => removeEvidence(s, id, deps));
    finish(r.ok, 'Evidência removida e vínculos desfeitos.', r.ok ? [] : r.error);
  };
  const removeImpact = removeId ? dependentsOfEvidence(state, removeId, reference) : null;

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Laboratório Prático', to: routes.labs },
          { label: content.lab.id, to: routes.lab },
          { label: 'Evidências' },
        ]}
      />
      <PageHeader title="Evidências do exercício" description={content.evidenceRule} />
      <div className="flex flex-col gap-8">
        <InlineFeedback tone="info">
          Use somente dados fictícios. Não registre dados pessoais, credenciais ou documentos reais.
        </InlineFeedback>
        <ErrorSummary issues={issues} />
        {message ? <InlineFeedback tone="info">{message}</InlineFeedback> : null}

        <section aria-labelledby="exemplos">
          <h2 id="exemplos" className="type-section-title mb-3">
            Materiais de referência
          </h2>
          <ul className="flex flex-col gap-3">
            {content.evidences.map((ev) => (
              <li key={ev.id} className="rounded-panel border border-line bg-surface p-4">
                <p className="type-meta text-fg-muted">
                  {ev.id} · {ev.kindLabel}
                </p>
                <h3 className="type-subsection-title">{ev.title}</h3>
                <p className="type-body-reading reading mt-1">{ev.content}</p>
                <p className="type-body-ui mt-2 text-fg-muted">Limitação: {ev.limitation}</p>
                <div className="mt-3">
                  {activeRefs.has(ev.id) ? (
                    <StatusLabel>Já adicionada ao exercício</StatusLabel>
                  ) : (
                    <Button variant="secondary" onClick={() => addExample(ev.id)}>
                      Adicionar ao exercício
                      <span className="sr-only">: {ev.id}</span>
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="proprio" className="flex flex-col gap-4">
          <h2 id="proprio" className="type-section-title">
            Registro sintético próprio
          </h2>
          <TextField
            label="Título"
            value={synthetic.title}
            maxLength={E14_LIMITS.title}
            onChange={(e) => setSynthetic((s) => ({ ...s, title: e.target.value }))}
            error={fieldError(issues, 'title')}
          />
          <TextArea
            label="Descrição do registro (fictício)"
            value={synthetic.description}
            maxLength={E14_LIMITS.evidenceDescription}
            onChange={(e) => setSynthetic((s) => ({ ...s, description: e.target.value }))}
            error={fieldError(issues, 'description')}
          />
          <TextArea
            label="Contexto e limitação"
            value={synthetic.contextAndLimitation}
            maxLength={E14_LIMITS.evidenceContext}
            onChange={(e) => setSynthetic((s) => ({ ...s, contextAndLimitation: e.target.value }))}
            error={fieldError(issues, 'contextAndLimitation')}
          />
          <div>
            <Button onClick={addSynthetic}>Adicionar registro sintético</Button>
          </div>
        </section>

        <section aria-labelledby="ativas">
          <h2 id="ativas" className="type-section-title mb-3">
            Evidências ativas ({active.length} de {E14_LIMITS.activeEvidence})
          </h2>
          {active.length === 0 ? (
            <p className="type-body-ui">Nenhuma evidência ativa.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {active.map((e) => {
                const linked = (state.deliverable?.lines ?? []).filter((l) =>
                  l.evidenceLinks.includes(e.id),
                );
                return (
                  <li key={e.id} className="rounded-panel border border-line bg-surface p-4">
                    <h3 className="type-subsection-title">{evidenceTitle(e)}</h3>
                    <p className="type-meta text-fg-muted">
                      Revisão {e.revision} ·{' '}
                      {linked.length > 0
                        ? `vinculada a ${linked.map((l) => l.exampleId).join(', ')}`
                        : 'sem vínculo com linhas'}
                    </p>
                    {e.originKind === 'synthetic_record' ? (
                      <p className="type-body-ui mt-2">{e.description}</p>
                    ) : null}
                    <div className="mt-3">
                      <TextArea
                        label="Anotação de análise"
                        value={notes[e.id] ?? e.analysisNote}
                        maxLength={E14_LIMITS.note}
                        rows={2}
                        onChange={(ev) => setNotes((n) => ({ ...n, [e.id]: ev.target.value }))}
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-3">
                      <Button variant="secondary" onClick={() => saveNote(e.id)}>
                        Salvar anotação
                        <span className="sr-only">: {evidenceTitle(e)}</span>
                      </Button>
                      <Button variant="quiet" onClick={() => setRemoveId(e.id)}>
                        Remover evidência
                        <span className="sr-only">: {evidenceTitle(e)}</span>
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-3">
            <SaveStatusLabel status={saveStatus} error={saveError} />
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={removeId !== null}
        title="Remover esta evidência?"
        confirmLabel="Remover evidência"
        onConfirm={confirmRemove}
        onCancel={() => setRemoveId(null)}
      >
        <p>Os vínculos com as linhas serão desfeitos e as linhas afetadas voltarão a rascunho.</p>
        {removeImpact && (removeImpact.examinations > 0 || removeImpact.completion) ? (
          <p>
            Também ficarão desatualizados: {removeImpact.examinations > 0 ? 'exames em AUD-14' : ''}
            {removeImpact.examinations > 0 && removeImpact.completion ? ' e ' : ''}
            {removeImpact.completion ? 'a conclusão do exercício' : ''}.
          </p>
        ) : null}
      </ConfirmDialog>
    </>
  );
}
