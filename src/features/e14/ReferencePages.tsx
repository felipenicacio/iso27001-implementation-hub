import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useE14 } from '../../app/e14.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { ContentBlocks, RelatedContent } from '../../components/Content.tsx';
import type { RelatedItem } from '../../components/Content.tsx';
import { InlineFeedback, StatusLabel } from '../../components/Feedback.tsx';
import { ErrorSummary, TextArea } from '../../components/Form.tsx';
import { Breadcrumb, PageHeader } from '../../components/PageHeader.tsx';
import { saveReflection, setReading } from '../../domain/e14/commands.ts';
import type { RuleIssue } from '../../domain/e14/rules.ts';
import { E14_LIMITS } from '../../domain/e14/schema.ts';
import { routes } from '../../shared/routes.ts';
import { NotFoundPage } from '../support/NotFoundPage.tsx';
import { LIMIT_NOTICE, SaveStatusLabel } from './common.tsx';

function Index({
  title,
  description,
  items,
}: {
  title: string;
  description: string;
  items: { id: string; title: string; summary: string; to: string; meta: string }[];
}) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <ul className="divide-y divide-line rounded-panel border border-line bg-surface">
        {items.map((item) => (
          <li key={item.id} className="flex flex-col gap-1 px-4 py-4">
            <p className="type-meta text-fg-muted">
              {item.id} · {item.meta}
            </p>
            <Link to={item.to} className="link type-subsection-title">
              {item.title}
            </Link>
            <p className="type-body-ui text-fg-muted">{item.summary}</p>
          </li>
        ))}
      </ul>
      <p className="type-meta mt-4 text-fg-muted">
        Este recorte do protótipo publica somente o conteúdo do exercício E14. Outros conteúdos
        ainda não estão disponíveis.
      </p>
    </>
  );
}

export function AcademyIndexPage() {
  const { content } = useE14();
  return (
    <Index
      title="Academia"
      description="Consulta e aprendizagem conceitual."
      items={[
        {
          id: content.lesson.id,
          title: content.lesson.title,
          summary: content.lesson.objective,
          to: routes.lesson,
          meta: `Aula · versão ${content.lesson.version}`,
        },
      ]}
    />
  );
}

export function ExplorerIndexPage() {
  const { content } = useE14();
  return (
    <Index
      title="Explorador ISO 27001"
      description="Pesquisa normativa contextual: fichas autorais, sem reprodução do texto da norma."
      items={content.explorer.map((e) => ({
        id: e.id,
        title: `${e.reference} ${e.title}`,
        summary: e.kindLabel,
        to: routes.explorerEntry(e.slug),
        meta: e.edition,
      }))}
    />
  );
}

export function LibraryIndexPage() {
  const { content } = useE14();
  return (
    <Index
      title="Biblioteca"
      description="Materiais, referências e ferramentas."
      items={[
        {
          id: content.library.id,
          title: content.library.title,
          summary: content.library.summary,
          to: routes.libraryResource,
          meta: `Guia textual · versão ${content.library.version}`,
        },
      ]}
    />
  );
}

export function LabIndexPage() {
  const { content, evaluation } = useE14();
  return (
    <Index
      title="Laboratório Prático"
      description="Atividades independentes e feedback qualitativo."
      items={[
        {
          id: content.lab.id,
          title: content.lab.title,
          summary: `Exercício E14. Situação: ${evaluation.progress.done} de ${evaluation.progress.total}.`,
          to: routes.lab,
          meta: 'Exercício integrado',
        },
      ]}
    />
  );
}

export function AuditIndexPage() {
  const { content } = useE14();
  return (
    <Index
      title="Auditoria e Certificação"
      description="Perspectiva de auditoria, prontidão e ciclo de certificação."
      items={[
        {
          id: content.audit.id,
          title: content.audit.title,
          summary: content.audit.objective,
          to: routes.audit,
          meta: 'Exame documental educacional',
        },
      ]}
    />
  );
}

const relatedFor = (
  kind: 'lesson' | 'explorer' | 'library',
  content: ReturnType<typeof useE14>['content'],
): RelatedItem[] => {
  const items: RelatedItem[] = [
    { label: 'Etapa E14: Elaborar SoA', to: routes.e14, kind: 'Jornada' },
  ];
  if (kind !== 'lesson')
    items.push({ label: content.lesson.title, to: routes.lesson, kind: 'Academia' });
  if (kind !== 'explorer')
    for (const entry of content.explorer)
      items.push({
        label: `${entry.reference} ${entry.title}`,
        to: routes.explorerEntry(entry.slug),
        kind: 'Explorador',
      });
  items.push({ label: content.lab.title, to: routes.lab, kind: 'Laboratório' });
  if (kind !== 'library')
    items.push({ label: content.library.title, to: routes.libraryResource, kind: 'Biblioteca' });
  items.push({ label: content.audit.title, to: routes.audit, kind: 'Auditoria' });
  return items;
};

export function LessonPage() {
  const { ready } = useE14();
  return ready ? (
    <LessonContent />
  ) : (
    <p className="type-meta text-fg-muted">Carregando dados locais…</p>
  );
}

function LessonContent() {
  const { content, state, run, saveStatus, saveError } = useE14();
  const stored = state.reflection;
  const [text, setText] = useState(stored?.text ?? '');
  const [issues, setIssues] = useState<RuleIssue[]>([]);
  const lesson = content.lesson;

  const save = async (confirmed: boolean) => {
    const result = await run((s, deps) => saveReflection(s, { text, confirmed }, deps));
    setIssues(result.ok ? [] : result.error);
  };
  const toggleReading = async () => {
    await run((s, deps) => setReading(s, !s.reading.done, deps));
  };
  const changedSinceConfirm = !!stored?.confirmed && stored.text !== text.trim();

  return (
    <>
      <Breadcrumb items={[{ label: 'Academia', to: routes.academy }, { label: lesson.id }]} />
      <PageHeader title={`${lesson.id} ${lesson.title}`} description={lesson.objective} />
      <div className="flex flex-col gap-8">
        <InlineFeedback tone="info">{LIMIT_NOTICE}</InlineFeedback>

        <nav aria-label="Seções da aula">
          <ol className="type-body-ui flex flex-wrap gap-x-4 gap-y-1">
            {lesson.sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="link">
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {lesson.sections.map((section) => (
          <section key={section.id} id={section.id} aria-labelledby={`${section.id}-t`}>
            <h2 id={`${section.id}-t`} className="type-section-title mb-3">
              {section.title}
            </h2>
            <ContentBlocks blocks={section.blocks} />
          </section>
        ))}

        <section aria-labelledby="leitura" className="flex flex-col gap-2">
          <h2 id="leitura" className="type-section-title">
            Leitura
          </h2>
          <p className="type-body-ui">
            Situação:{' '}
            {state.reading.done ? 'leitura marcada como concluída' : 'leitura não marcada'}. A
            marcação é opcional e não substitui a reflexão.
          </p>
          <div>
            <Button variant="secondary" onClick={toggleReading}>
              {state.reading.done ? 'Desmarcar leitura' : 'Marcar leitura como concluída'}
            </Button>
          </div>
        </section>

        <section aria-labelledby="reflexao" className="flex flex-col gap-4">
          <h2 id="reflexao" className="type-section-title">
            Reflexão
          </h2>
          <ErrorSummary issues={issues} />
          <TextArea
            label="Sua reflexão"
            hint={lesson.reflectionPrompt}
            value={text}
            maxLength={E14_LIMITS.reflection}
            rows={6}
            onChange={(e) => setText(e.target.value)}
            error={issues.find((i) => i.field === 'reflection')?.message}
          />
          <p className="type-body-ui" role="status">
            {stored?.confirmed && !changedSinceConfirm
              ? 'Reflexão confirmada.'
              : changedSinceConfirm
                ? 'O texto mudou desde a confirmação. Confirme novamente para atender ao critério C01.'
                : 'Reflexão ainda não confirmada.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => save(false)}>
              Salvar rascunho
            </Button>
            <Button onClick={() => save(true)}>Confirmar reflexão</Button>
          </div>
          <SaveStatusLabel
            status={saveStatus}
            error={saveError}
            dirty={text.trim() !== (stored?.text ?? '')}
          />
          <p className="type-meta text-fg-muted">
            A plataforma verifica apenas o preenchimento e a confirmação; a adequação conceitual é
            autoavaliada.
          </p>
        </section>

        <div className="flex flex-wrap gap-3">
          <ButtonLink to={routes.lab}>Ir ao Laboratório</ButtonLink>
          <ButtonLink to={routes.e14} variant="secondary">
            Voltar à etapa E14
          </ButtonLink>
        </div>
      </div>
      <RelatedContent items={relatedFor('lesson', content)} />
    </>
  );
}

export function ExplorerEntryPage() {
  const { slug } = useParams();
  const { content } = useE14();
  const entry = content.explorer.find((e) => e.slug === slug);
  if (!entry) return <NotFoundPage />;
  const related = entry.related.flatMap((id) => {
    const target = content.explorer.find((e) => e.id === id);
    return target
      ? [
          {
            label: `${target.reference} ${target.title}`,
            to: routes.explorerEntry(target.slug),
            kind: 'Explorador',
          },
        ]
      : [];
  });
  return (
    <>
      <Breadcrumb
        items={[{ label: 'Explorador ISO 27001', to: routes.explorer }, { label: entry.reference }]}
      />
      <PageHeader title={`${entry.reference} ${entry.title}`} description={entry.kindLabel} />
      <div className="flex flex-col gap-6">
        <p className="type-meta flex flex-wrap gap-2">
          <StatusLabel>{entry.edition}</StatusLabel>
          <StatusLabel>Ficha autoral</StatusLabel>
        </p>
        <ContentBlocks blocks={entry.blocks} />
        <InlineFeedback tone="info" title="Limite desta ficha">
          {entry.limit}
        </InlineFeedback>
      </div>
      <RelatedContent
        items={[
          ...related,
          { label: 'Etapa E14: Elaborar SoA', to: routes.e14, kind: 'Jornada' },
          { label: content.lesson.title, to: routes.lesson, kind: 'Academia' },
          { label: content.lab.title, to: routes.lab, kind: 'Laboratório' },
        ]}
      />
    </>
  );
}

export function LibraryResourcePage() {
  const { content } = useE14();
  const lib = content.library;
  return (
    <>
      <Breadcrumb items={[{ label: 'Biblioteca', to: routes.library }, { label: lib.id }]} />
      <PageHeader title={`${lib.id} ${lib.title}`} description={lib.summary} />
      <div className="flex flex-col gap-6">
        <InlineFeedback tone="info">
          Guia textual consultável nesta página. Não há arquivo para baixar nesta versão.{' '}
          {LIMIT_NOTICE}
        </InlineFeedback>
        <ContentBlocks blocks={lib.blocks} />
      </div>
      <RelatedContent items={relatedFor('library', content)} />
    </>
  );
}
