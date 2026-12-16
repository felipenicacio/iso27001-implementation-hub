import { Link } from 'react-router-dom';
import { usePreferences } from '../../app/preferences.tsx';
import { useSession } from '../../app/session.tsx';
import { InlineFeedback } from '../../components/Feedback.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import type { Theme } from '../../domain/session/schema.ts';
import { formatDateTime } from '../../shared/format.ts';

const THEMES: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
];

/** UX19: tema e informações sobre dados locais. Backup e reinício chegam no marco M2 (G-M2.2). */
export function PreferencesPage() {
  const { theme, setTheme, saveError } = usePreferences();
  const { state } = useSession();

  return (
    <>
      <PageHeader title="Preferências e dados locais" />

      <div className="flex flex-col gap-8">
        {saveError ? (
          <InlineFeedback tone="error" title="Preferência não salva">
            {saveError}
          </InlineFeedback>
        ) : null}

        <fieldset className="flex flex-col gap-2">
          <legend className="type-section-title mb-2">Tema</legend>
          {THEMES.map((option) => (
            <label key={option.value} className="flex min-h-11 items-center gap-3">
              <input
                type="radio"
                name="tema"
                value={option.value}
                checked={theme === option.value}
                onChange={() => setTheme(option.value)}
                className="size-5 accent-primary"
              />
              <span className="type-body-ui">{option.label}</span>
            </label>
          ))}
        </fieldset>

        <section aria-labelledby="dados-locais">
          <h2 id="dados-locais" className="type-section-title mb-2">
            Dados locais
          </h2>
          <p className="type-body-reading reading mb-3">
            O progresso fica neste navegador, sem conta. Limpar os dados do site ou trocar de
            navegador pode apagá-lo.{' '}
            <Link to="/ajuda" className="link">
              Ajuda e limites
            </Link>
          </p>
          {state.status === 'loading' ? (
            <p className="type-meta text-fg-muted">Carregando dados locais…</p>
          ) : null}
          {state.status === 'error' ? (
            <InlineFeedback tone="error" title="Dados locais indisponíveis">
              {state.message}
            </InlineFeedback>
          ) : null}
          {state.status === 'ready' ? (
            <p className="type-body-ui" role="status">
              {state.session
                ? `Sessão local iniciada em ${formatDateTime(state.session.startedAt)}.`
                : 'Nenhuma sessão local iniciada.'}
            </p>
          ) : null}
        </section>
      </div>
    </>
  );
}
