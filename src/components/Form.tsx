import { useEffect, useId, useRef } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { Button } from './Button.tsx';
import type { RuleIssue } from '../domain/e14/rules.ts';

const controlClass =
  'block w-full rounded-control border border-control bg-surface px-3 py-2 text-fg min-h-11 disabled:text-disabled';

interface FieldShell {
  label: string;
  hint?: string;
  error?: string | undefined;
  id?: string;
}

function FieldFrame({
  id,
  label,
  hint,
  error,
  children,
  counter,
}: FieldShell & { id: string; children: ReactNode; counter?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="type-label">
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="type-meta text-fg-muted">
          {hint}
        </p>
      ) : null}
      {children}
      {counter ? <p className="type-meta text-fg-muted">{counter}</p> : null}
      {error ? (
        <p id={`${id}-error`} className="type-body-ui text-error">
          <span className="sr-only">Erro: </span>
          {error}
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (id: string, hint?: string, error?: string): string | undefined => {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length ? ids.join(' ') : undefined;
};

export function TextField({
  label,
  hint,
  error,
  maxLength,
  value,
  ...props
}: FieldShell & Omit<ComponentProps<'input'>, 'id'> & { value: string }) {
  const id = useId();
  return (
    <FieldFrame
      id={id}
      label={label}
      hint={hint}
      error={error}
      {...(maxLength ? { counter: `${value.length} de ${maxLength} caracteres` } : {})}
    >
      <input
        id={id}
        type="text"
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={controlClass}
        {...props}
      />
    </FieldFrame>
  );
}

export function TextArea({
  label,
  hint,
  error,
  maxLength,
  value,
  rows = 4,
  ...props
}: FieldShell & Omit<ComponentProps<'textarea'>, 'id'> & { value: string }) {
  const id = useId();
  return (
    <FieldFrame
      id={id}
      label={label}
      hint={hint}
      error={error}
      {...(maxLength ? { counter: `${value.length} de ${maxLength} caracteres` } : {})}
    >
      <textarea
        id={id}
        rows={rows}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={controlClass}
        {...props}
      />
    </FieldFrame>
  );
}

export function SelectField({
  label,
  hint,
  error,
  options,
  placeholder = 'Selecione',
  ...props
}: FieldShell &
  Omit<ComponentProps<'select'>, 'id'> & {
    options: { value: string; label: string }[];
    placeholder?: string;
  }) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={controlClass}
        {...props}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldFrame>
  );
}

export function RadioGroup<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
  error,
  hint,
}: {
  legend: string;
  name: string;
  value: T | null;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  error?: string | undefined;
  hint?: string;
}) {
  const id = useId();
  return (
    <fieldset
      className="flex flex-col gap-1"
      aria-describedby={describedBy(id, hint, error)}
      aria-invalid={error ? true : undefined}
    >
      <legend className="type-label mb-1">{legend}</legend>
      {hint ? (
        <p id={`${id}-hint`} className="type-meta text-fg-muted">
          {hint}
        </p>
      ) : null}
      {options.map((o) => (
        <label key={o.value} className="flex min-h-11 items-center gap-3">
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={value === o.value}
            onChange={() => onChange(o.value)}
            className="size-5 accent-primary"
          />
          <span className="type-body-ui">{o.label}</span>
        </label>
      ))}
      {error ? (
        <p id={`${id}-error`} className="type-body-ui text-error">
          <span className="sr-only">Erro: </span>
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

export function CheckboxField({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex min-h-11 items-start gap-3 py-2">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 size-5 shrink-0 accent-primary"
      />
      <span className="type-body-ui">{label}</span>
    </label>
  );
}

/** DS-19: resumo de erros no topo do formulário; foca o resumo e cada link leva ao campo. */
export function ErrorSummary({ issues }: { issues: RuleIssue[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const errors = issues.filter((i) => i.severity === 'error');
  useEffect(() => {
    if (errors.length > 0) ref.current?.focus();
  }, [errors.length, issues]);
  if (errors.length === 0) return null;
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="alert"
      className="rounded-panel border border-error bg-error-surface p-4 text-error"
    >
      <p className="type-label">
        Revise {errors.length === 1 ? 'o campo' : 'os campos'} abaixo antes de continuar
      </p>
      <ul className="type-body-ui mt-2 list-disc pl-5">
        {errors.map((issue, index) => (
          <li key={`${issue.code}-${issue.field}-${index}`}>
            <span className="type-meta">{issue.code}</span> {issue.message}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Mensagem de campo para um conjunto de issues. */
export function fieldError(issues: RuleIssue[], field: string): string | undefined {
  return issues.find((i) => i.field === field && i.severity === 'error')?.message;
}

/** DS-20: diálogo de confirmação baseado em <dialog>; foco volta ao gatilho ao fechar. */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Cancelar',
  onConfirm,
  onCancel,
  busy,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onCancel}
      className="sheet m-auto w-[min(32rem,92vw)] rounded-panel border border-line bg-surface p-0 text-fg"
    >
      <div className="flex flex-col gap-4 p-5">
        <h2 id={titleId} className="type-subsection-title">
          {title}
        </h2>
        <div className="type-body-ui flex flex-col gap-2">{children}</div>
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button onClick={onConfirm} disabled={busy}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
