import { AlertTriangle, CircleAlert, Info } from 'lucide-react';
import type { ReactNode } from 'react';

type Tone = 'info' | 'warning' | 'error';

const toneClass: Record<Tone, string> = {
  info: 'border-control bg-surface text-fg',
  warning: 'border-warning bg-warning-surface text-warning',
  error: 'border-error bg-error-surface text-error',
};

const toneIcon = { info: Info, warning: AlertTriangle, error: CircleAlert } as const;

/** DS-18: alerta contextual com ícone e texto (a cor nunca é o único indicador). */
export function InlineFeedback({
  tone = 'info',
  title,
  children,
}: {
  tone?: Tone;
  title?: string;
  children: ReactNode;
}) {
  const Icon = toneIcon[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex gap-3 rounded-panel border p-4 ${toneClass[tone]}`}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0">
        {title ? <p className="type-label">{title}</p> : null}
        <div className="type-body-ui">{children}</div>
      </div>
    </div>
  );
}

/** DS-21: estado vazio/erro com contexto e ação de recuperação, sem decoração genérica. */
export function EmptyState({
  title,
  children,
  actions,
}: {
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section
      aria-labelledby="empty-state-title"
      className="rounded-panel border border-line bg-surface p-6"
    >
      <h2 id="empty-state-title" className="type-subsection-title text-fg">
        {title}
      </h2>
      {children ? (
        <div className="type-body-reading reading mt-2 text-fg-muted">{children}</div>
      ) : null}
      {actions ? <div className="mt-4 flex flex-wrap gap-3">{actions}</div> : null}
    </section>
  );
}

/** DS-06: rótulo textual de estado (não depende só de cor). */
export function StatusLabel({ children }: { children: ReactNode }) {
  return (
    <span className="type-meta inline-flex items-center rounded-control border border-control px-2 py-0.5 text-fg-muted">
      {children}
    </span>
  );
}
