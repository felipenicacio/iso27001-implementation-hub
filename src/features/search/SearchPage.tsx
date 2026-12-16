import { useId } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useServices } from '../../app/services.tsx';
import { ENVIRONMENT_IDS, ENVIRONMENT_LABELS } from '../../app/navigation.ts';
import type { EnvironmentId } from '../../application/search.ts';
import { searchIndex } from '../../application/search.ts';
import { Button } from '../../components/Button.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';

function isEnvironment(value: string | null): value is EnvironmentId {
  return value !== null && (ENVIRONMENT_IDS as string[]).includes(value);
}

/** UX18: busca global determinística sobre o catálogo disponível (sem dados do estudante). */
export function SearchPage() {
  const { searchIndex: index } = useServices();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const envParam = params.get('ambiente');
  const environment = isEnvironment(envParam) ? envParam : undefined;
  const results = q.trim() ? searchIndex(index, q, environment) : [];
  const fieldId = useId();
  const selectId = useId();

  const submit = (form: HTMLFormElement) => {
    const data = new FormData(form);
    const next = new URLSearchParams();
    const query = String(data.get('q') ?? '').trim();
    const env = String(data.get('ambiente') ?? '');
    if (query) next.set('q', query);
    if (isEnvironment(env)) next.set('ambiente', env);
    setParams(next);
  };

  return (
    <>
      <PageHeader title="Busca" description="Pesquise por título, referência ou fase." />

      {/* key força a releitura dos valores quando a URL muda (ex.: busca pelo cabeçalho). */}
      <form
        key={`${q}|${environment ?? ''}`}
        role="search"
        aria-label="Busca no Hub"
        className="mb-6 flex flex-wrap items-end gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit(event.currentTarget);
        }}
      >
        <div className="flex min-w-60 flex-1 flex-col gap-1">
          <label htmlFor={fieldId} className="type-label">
            Termo ou referência
          </label>
          <input
            id={fieldId}
            name="q"
            type="search"
            defaultValue={q}
            autoComplete="off"
            className="type-body-ui min-h-11 rounded-control border border-control bg-surface px-3 text-fg"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={selectId} className="type-label">
            Ambiente
          </label>
          <select
            id={selectId}
            name="ambiente"
            defaultValue={environment ?? ''}
            className="type-body-ui min-h-11 rounded-control border border-control bg-surface px-3 text-fg"
          >
            <option value="">Todos</option>
            {ENVIRONMENT_IDS.map((id) => (
              <option key={id} value={id}>
                {ENVIRONMENT_LABELS[id]}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit">Pesquisar</Button>
        {environment ? (
          <Button
            variant="quiet"
            onClick={() => {
              const next = new URLSearchParams();
              if (q) next.set('q', q);
              setParams(next);
            }}
          >
            Limpar filtros
          </Button>
        ) : null}
      </form>

      <div role="status" aria-live="polite" className="type-meta mb-3 text-fg-muted">
        {q.trim()
          ? `${results.length} ${results.length === 1 ? 'resultado' : 'resultados'} para “${q.trim()}”.`
          : 'Digite um termo para pesquisar nos conteúdos disponíveis.'}
      </div>

      {q.trim() && results.length === 0 ? (
        <p className="type-body-reading reading">
          Nenhum conteúdo disponível para este termo. Tente outra referência ou limpe os filtros.
        </p>
      ) : null}

      {results.length > 0 ? (
        <ul className="divide-y divide-line rounded-panel border border-line bg-surface">
          {results.map((result) => (
            <li
              key={result.href}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <span>
                <Link to={result.href} className="link type-label">
                  {result.title}
                </Link>
                <span className="type-meta ml-2 text-fg-muted">
                  {ENVIRONMENT_LABELS[result.environment]}, {result.kindLabel}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
