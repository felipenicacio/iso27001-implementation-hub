import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useServices } from '../../app/services.tsx';
import { useSession } from '../../app/session.tsx';
import { NAV_ITEMS } from '../../app/navigation.ts';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { InlineFeedback, StatusLabel } from '../../components/Feedback.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { formatDateTime, phasePath } from '../../shared/format.ts';

/** UX01: Início. Nesta fundação não há progresso a exibir; nada é simulado. */
export function HomePage() {
  const { catalog } = useServices();
  const { state, startJourney } = useSession();
  const navigate = useNavigate();
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const onStart = async () => {
    setStarting(true);
    setStartError(null);
    const result = await startJourney();
    setStarting(false);
    if (result.ok) navigate('/jornada');
    else setStartError(result.error);
  };

  const session = state.status === 'ready' ? state.session : null;
  const environments = NAV_ITEMS.filter((item) => item.description);

  return (
    <>
      <PageHeader
        title="ISO 27001 Implementation Hub"
        description="Aprenda a conduzir a implementação de um SGSI."
      />

      <div className="mb-8 flex flex-col gap-4">
        <InlineFeedback tone="info">
          Esta é a fundação técnica do protótipo: a navegação e a estrutura da jornada já funcionam,
          mas os conteúdos e exercícios ainda não estão disponíveis. O Hub é uma ferramenta
          educacional e não emite certificação.
        </InlineFeedback>

        {state.status === 'error' ? (
          <InlineFeedback tone="error" title="Dados locais indisponíveis">
            {state.message}
          </InlineFeedback>
        ) : null}
        {startError ? (
          <InlineFeedback tone="error" title="A jornada não foi iniciada">
            {startError}
          </InlineFeedback>
        ) : null}

        <div className="flex flex-wrap items-center gap-4">
          {session ? (
            <ButtonLink to="/jornada">Continuar jornada</ButtonLink>
          ) : (
            <Button onClick={onStart} disabled={starting || state.status === 'loading'}>
              {starting ? 'Iniciando…' : 'Iniciar jornada'}
            </Button>
          )}
          <p className="type-meta text-fg-muted">
            {session
              ? `Sessão local iniciada em ${formatDateTime(session.startedAt)}.`
              : 'Dados locais no navegador. Sem conta e sem cadastro.'}{' '}
            <Link to="/ajuda" className="link">
              Como funciona
            </Link>
          </p>
        </div>
      </div>

      <section aria-labelledby="percurso" className="mb-8">
        <h2 id="percurso" className="type-section-title mb-3">
          Percurso de implementação
        </h2>
        <ol className="divide-y divide-line rounded-panel border border-line bg-surface">
          {catalog.phases.map((phase) => (
            <li
              key={phase.id}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
            >
              <Link to={phasePath(phase.order)} className="link type-label">
                {phase.title}
              </Link>
              <StatusLabel>Estrutura informativa</StatusLabel>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="ambientes">
        <h2 id="ambientes" className="type-section-title mb-3">
          Ambientes
        </h2>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {environments.map((item) => (
            <li key={item.id}>
              <Link to={item.path} className="link">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
