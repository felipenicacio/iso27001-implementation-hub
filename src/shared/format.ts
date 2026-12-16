const formatter = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' });

export function formatDateTime(iso: string): string {
  return formatter.format(new Date(iso));
}

export function phasePath(order: number): string {
  return `/jornada/fases/${String(order).padStart(2, '0')}`;
}
