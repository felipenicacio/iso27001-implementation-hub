import {
  Compass,
  FlaskConical,
  GraduationCap,
  House,
  Library,
  Route,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { EnvironmentId } from '../application/search.ts';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  /** Papel do destino na arquitetura de informação (Notion, seção 4). */
  description?: string;
  end?: boolean;
}

/** Ordem do menu lateral conforme a especificação de UX: Início e Preferências são apoio. */
export const NAV_ITEMS: NavItem[] = [
  { id: 'inicio', label: 'Início', path: '/', icon: House, end: true },
  {
    id: 'jornada',
    label: 'Jornada de Implementação',
    path: '/jornada',
    icon: Route,
    description: 'Percurso central e fichas das etapas.',
  },
  {
    id: 'academia',
    label: 'Academia',
    path: '/academia',
    icon: GraduationCap,
    description: 'Consulta e aprendizagem conceitual.',
  },
  {
    id: 'explorador',
    label: 'Explorador ISO 27001',
    path: '/explorador',
    icon: Compass,
    description: 'Pesquisa normativa contextual.',
  },
  {
    id: 'laboratorio',
    label: 'Laboratório Prático',
    path: '/laboratorio',
    icon: FlaskConical,
    description: 'Atividades independentes e feedback qualitativo.',
  },
  {
    id: 'auditoria',
    label: 'Auditoria e Certificação',
    path: '/auditoria',
    icon: ShieldCheck,
    description: 'Perspectiva de auditoria, prontidão e ciclo de certificação.',
  },
  {
    id: 'biblioteca',
    label: 'Biblioteca',
    path: '/biblioteca',
    icon: Library,
    description: 'Materiais, referências e ferramentas.',
  },
  { id: 'preferencias', label: 'Preferências', path: '/preferencias', icon: Settings },
];

export const ENVIRONMENT_LABELS: Record<EnvironmentId, string> = {
  jornada: 'Jornada de Implementação',
  academia: 'Academia',
  explorador: 'Explorador ISO 27001',
  laboratorio: 'Laboratório Prático',
  auditoria: 'Auditoria e Certificação',
  biblioteca: 'Biblioteca',
};

export const ENVIRONMENT_IDS = Object.keys(ENVIRONMENT_LABELS) as EnvironmentId[];
