import { Link } from 'react-router-dom';
import type { ComponentProps, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet';

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 font-semibold transition-colors duration-[120ms] disabled:cursor-not-allowed disabled:text-disabled';

const variants: Record<ButtonVariant, string> = {
  primary:
    'btn-primary bg-primary text-on-primary hover:bg-primary-hover disabled:border disabled:border-control disabled:bg-selected disabled:hover:bg-selected',
  secondary: 'border border-control bg-surface text-fg hover:bg-selected',
  quiet: 'text-primary underline underline-offset-4 hover:text-primary-hover',
};

export function buttonClass(variant: ButtonVariant = 'primary'): string {
  return `${base} ${variants[variant]}`;
}

export function Button({
  variant = 'primary',
  type = 'button',
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: ButtonVariant }) {
  return <button type={type} className={`${buttonClass(variant)} ${className}`} {...props} />;
}

export function ButtonLink({
  variant = 'primary',
  to,
  children,
}: {
  variant?: ButtonVariant;
  to: string;
  children: ReactNode;
}) {
  return (
    <Link to={to} className={buttonClass(variant)}>
      {children}
    </Link>
  );
}

/** Botão somente com ícone: nome acessível obrigatório e alvo de 44 px (DS-05). */
export function IconButton({
  label,
  className = '',
  children,
  type = 'button',
  ...props
}: Omit<ComponentProps<'button'>, 'aria-label'> & { label: string }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex size-11 items-center justify-center rounded-control border border-control bg-surface text-fg transition-colors duration-[120ms] hover:bg-selected ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
