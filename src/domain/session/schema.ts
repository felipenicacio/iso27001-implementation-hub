import { z } from 'zod';
import { ScopeSchema } from '../catalog/schema.ts';
import { E14StateSchema } from '../e14/schema.ts';

/** Versão do schema de persistência local (independente de catalogVersion). */
export const STORAGE_SCHEMA_VERSION = 1;

/** JourneySession: sem identidade real, empresa ou dados pessoais (MD-11). */
export const JourneySessionSchema = z.strictObject({
  id: z.uuid(),
  scope: ScopeSchema,
  schemaVersion: z.literal(STORAGE_SCHEMA_VERSION),
  catalogVersion: z.string().min(1),
  methodologyVersion: z.string().min(1),
  rulesVersion: z.string().min(1),
  startedAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  lastStepId: z
    .string()
    .regex(/^E(0[1-9]|[12][0-9]|3[0-2])$/)
    .optional(),
  lastRoute: z.string().startsWith('/').max(200).optional(),
  /** Contador de gravações, usado para detectar alterações concorrentes em outra aba. */
  revision: z.number().int().min(0).optional(),
  /** Estado do exercício E14 (recorte prototype-e14). Ausente em sessões criadas no M1. */
  e14: E14StateSchema.optional(),
});
export type JourneySession = z.infer<typeof JourneySessionSchema>;

export const ThemeSchema = z.enum(['light', 'dark']);
export type Theme = z.infer<typeof ThemeSchema>;

/** Preferências pequenas e não sensíveis. */
export const PreferencesSchema = z.strictObject({
  theme: ThemeSchema.optional(),
  sidebarCollapsed: z.boolean().optional(),
});
export type Preferences = z.infer<typeof PreferencesSchema>;

/** Envelope de backup versionado (MD-10, MD-12). Não contém catálogo, segredos nem conteúdo executável. */
export const BackupEnvelopeSchema = z.strictObject({
  kind: z.literal('iso27001-hub-backup'),
  schemaVersion: z.literal(STORAGE_SCHEMA_VERSION),
  catalogVersion: z.string().min(1),
  methodologyVersion: z.string().min(1),
  rulesVersion: z.string().min(1),
  scope: ScopeSchema,
  exportedAt: z.iso.datetime(),
  session: JourneySessionSchema.nullable(),
  preferences: PreferencesSchema,
});
export type BackupEnvelope = z.infer<typeof BackupEnvelopeSchema>;
