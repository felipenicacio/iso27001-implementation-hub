import { Link, useParams } from 'react-router-dom';
import { useServices } from '../../app/services.tsx';
import { ButtonLink } from '../../components/Button.tsx';
import { EmptyState, StatusLabel } from '../../components/Feedback.tsx';
import { Breadcrumb, PageHeader } from '../../components/PageHeader.tsx';
import { StepE14Page } from '../e14/StepE14Page.tsx';
import { ProgressIndicator } from '../e14/common.tsx';
import { useE14 } from '../../app/e14.tsx';
import { NotFoundPage } from '../support/NotFoundPage.tsx';
import { phasePath } from '../../shared/format.ts';

/** UX02: visão geral da jornada (lista acessível das seis fases). */
export function JourneyPage() {
  const { catalog } = useServices();
  return (
    <>
      <PageHeader
        title="Jornada de Implementação"
        description="Metodologia em seis fases e 32 etapas previstas. Neste recorte do protótipo, somente a etapa E14 está disponível, com um exercício demonstrativo."
      />
      <ol className="divide-y divide-line rounded-panel border border-line bg-surface">
        {catalog.phases.map((phase) => (
          <li
            key={phase.id}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-4"
          >
            <div>
              <p className="type-subsection-title">{phase.title}</p>
              <p className="type-meta text-fg-muted">Fase {phase.order}</p>
            </div>
            <div className="flex items-center gap-3">
              <StatusLabel>Estrutura informativa</StatusLabel>
              <Link to={phasePath(phase.order)} className="link">
                Explorar fase
                <span className="sr-only">: {phase.title}</span>
              </Link>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

/** UX03: detalhe da fase. Etapas não disponíveis aparecem como informação, sem link falso. */
export function PhasePage() {
  const { catalog } = useServices();
  const { evaluation } = useE14();
  const { order } = useParams();
  const phase = catalog.phases.find((p) => String(p.order).padStart(2, '0') === order);
  if (!phase) return <NotFoundPage />;

  const steps = catalog.steps
    .filter((s) => s.phaseId === phase.id)
    .sort((a, b) => a.order - b.order);

  return (
    <>
      <Breadcrumb items={[{ label: 'Jornada', to: '/jornada' }, { label: phase.title }]} />
      <PageHeader title={phase.title} description={phase.objective} />
      <p className="type-body-ui mb-6 text-fg-muted">
        Marco {phase.gateId}: não avaliado neste protótipo.
      </p>

      {steps.some((s) => s.id === 'E14') ? (
        <div className="mb-6">
          <ProgressIndicator evaluation={evaluation} />
          <p className="type-meta text-fg-muted">
            Progresso do exercício demonstrativo. A etapa E14 integral não é avaliada neste
            protótipo.
          </p>
        </div>
      ) : null}

      <section aria-labelledby="etapas">
        <h2 id="etapas" className="type-section-title mb-3">
          Etapas
        </h2>
        {steps.length === 0 ? (
          <EmptyState
            title="Nenhuma etapa publicada nesta fase"
            actions={
              <ButtonLink to="/jornada" variant="secondary">
                Voltar à jornada
              </ButtonLink>
            }
          >
            As etapas desta fase ainda não foram publicadas no catálogo desta versão.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-line rounded-panel border border-line bg-surface">
            {steps.map((step) => (
              <li
                key={step.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <span>
                  <span className="type-meta text-fg-muted">{step.id}</span>{' '}
                  <span className="type-label">{step.title}</span>
                </span>
                {step.availability === 'available' ? (
                  <Link to={`/jornada/etapas/${step.id}`} className="link">
                    Abrir etapa
                  </Link>
                ) : (
                  <StatusLabel>Ainda não disponível</StatusLabel>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/** UX04: ficha da etapa. Rota existente de etapa não disponível não vira página vazia. */
export function StepPage() {
  const { catalog } = useServices();
  const { stepId } = useParams();
  const step = catalog.steps.find((s) => s.id === stepId);
  if (!step) return <NotFoundPage />;
  if (step.id === 'E14' && step.availability === 'available') return <StepE14Page />;
  const phase = catalog.phases.find((p) => p.id === step.phaseId);

  const crumbs = [
    { label: 'Jornada', to: '/jornada' },
    ...(phase ? [{ label: phase.title, to: phasePath(phase.order) }] : []),
    { label: step.id },
  ];

  return (
    <>
      <Breadcrumb items={crumbs} />
      <PageHeader title={`${step.id} ${step.title}`} />
      <EmptyState
        title="Esta etapa ainda não está disponível"
        actions={
          <>
            {phase ? (
              <ButtonLink to={phasePath(phase.order)} variant="secondary">
                Voltar à fase
              </ButtonLink>
            ) : null}
            <ButtonLink to="/" variant="quiet">
              Ir ao Início
            </ButtonLink>
          </>
        }
      >
        A ficha desta etapa ainda não foi publicada nesta versão do Hub.
      </EmptyState>
    </>
  );
}
