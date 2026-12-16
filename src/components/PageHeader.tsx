import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useDocumentTitle } from '../shared/useDocumentTitle.ts';

export function PageHeader({ title, description }: { title: string; description?: ReactNode }) {
  useDocumentTitle(title);
  return (
    <header className="mb-6">
      <h1 className="type-page-title text-fg">{title}</h1>
      {description ? (
        <p className="type-body-reading reading mt-2 text-fg-muted">{description}</p>
      ) : null}
    </header>
  );
}

export interface Crumb {
  label: string;
  to?: string;
}

/** DS-03: caminho hierárquico; o item atual não é link e recebe aria-current. */
export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Trilha de navegação" className="type-meta mb-3 text-fg-muted">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-2">
              {item.to && !last ? (
                <Link to={item.to} className="link">
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? 'page' : undefined}
                  className={last ? 'text-fg' : undefined}
                >
                  {item.label}
                </span>
              )}
              {last ? null : <span aria-hidden="true">/</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
