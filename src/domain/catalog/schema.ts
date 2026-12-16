import { z } from 'zod';

/**
 * Contratos do catálogo editorial (somente leitura em runtime).
 * Fonte: Notion, "Especificação do Modelo de Dados e Relacionamentos V1", seções 2 e 3.
 * O domínio não depende de React, navegador ou provedor de IA.
 */

export const ScopeSchema = z.enum(['prototype-e14', 'full-v1']);
export type Scope = z.infer<typeof ScopeSchema>;

const PhaseIdSchema = z.string().regex(/^F[1-6]$/, 'ID de fase deve ser F1 a F6');
const StepIdSchema = z
  .string()
  .regex(/^E(0[1-9]|[12][0-9]|3[0-2])$/, 'ID de etapa deve ser E01 a E32');
const GateIdSchema = z.string().regex(/^G[1-6]$/, 'ID de marco deve ser G1 a G6');

export const SourceRefSchema = z.strictObject({
  id: z.string().min(1),
  title: z.string().min(1),
  publisher: z.string().min(1),
  edition: z.string().optional(),
  url: z.url().optional(),
  licenseOrUsage: z.string().min(1),
  referenceNote: z.string().optional(),
});
export type SourceRef = z.infer<typeof SourceRefSchema>;

export const PhaseSchema = z.strictObject({
  id: PhaseIdSchema,
  order: z.number().int().positive(),
  title: z.string().min(1),
  /** Pendente de redação editorial aprovada; não preencher sem decisão registrada no Notion. */
  objective: z.string().min(1).optional(),
  gateId: GateIdSchema,
});
export type Phase = z.infer<typeof PhaseSchema>;

export const StepAvailabilitySchema = z.enum(['available', 'planned']);
export type StepAvailability = z.infer<typeof StepAvailabilitySchema>;

export const StepSchema = z.strictObject({
  id: StepIdSchema,
  phaseId: PhaseIdSchema,
  order: z.number().int().positive(),
  title: z.string().min(1),
  availability: StepAvailabilitySchema,
});
export type Step = z.infer<typeof StepSchema>;

const RelationKindSchema = z.enum([
  'phase',
  'step',
  'content',
  'normative',
  'activity',
  'resource',
  'audit_guide',
]);

export const CatalogRelationSchema = z.strictObject({
  fromKind: RelationKindSchema,
  fromId: z.string().min(1),
  toKind: RelationKindSchema,
  toId: z.string().min(1),
  relationKind: z.string().min(1),
  relationRole: z.enum(['primary', 'complementary', 'normative_reference', 'contextual']),
});
export type CatalogRelation = z.infer<typeof CatalogRelationSchema>;

export const StepDependencySchema = z.strictObject({
  dependentStepId: StepIdSchema,
  prerequisiteStepId: StepIdSchema,
  kind: z.enum(['advisory', 'blocking_result']),
  reason: z.string().min(1),
});
export type StepDependency = z.infer<typeof StepDependencySchema>;

export const CatalogReleaseSchema = z.strictObject({
  catalogVersion: z.string().min(1),
  methodologyVersion: z.string().min(1),
  rulesVersion: z.string().min(1),
  scope: ScopeSchema,
  sources: z.array(SourceRefSchema),
  phases: z.array(PhaseSchema),
  steps: z.array(StepSchema),
  relations: z.array(CatalogRelationSchema),
  dependencies: z.array(StepDependencySchema),
});
export type CatalogRelease = z.infer<typeof CatalogReleaseSchema>;
