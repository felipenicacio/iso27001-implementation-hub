import { z } from 'zod';

/**
 * Conteúdo autoral do recorte E14 (somente leitura em runtime).
 * Fonte oficial: Notion, "Especificação Detalhada do Exercício Integrado E14". O texto é dado,
 * nunca HTML: os blocos abaixo são renderizados por componentes React sem interpretar marcação.
 */

export const BlockSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('p'), text: z.string().min(1) }),
  z.strictObject({ type: z.literal('h3'), text: z.string().min(1) }),
  z.strictObject({ type: z.literal('ul'), items: z.array(z.string().min(1)).min(1) }),
  z.strictObject({
    type: z.literal('table'),
    caption: z.string().min(1),
    headers: z.array(z.string().min(1)).min(1),
    rows: z.array(z.array(z.string().min(1))).min(1),
  }),
]);
export type Block = z.infer<typeof BlockSchema>;

export const FragmentIdSchema = z.enum(['EX14-01', 'EX14-02', 'EX14-03']);
export type FragmentId = z.infer<typeof FragmentIdSchema>;

export const EvidenceExampleIdSchema = z.enum([
  'EV14-01',
  'EV14-02',
  'EV14-03',
  'EV14-04',
  'EV14-05',
  'EV14-06',
]);
export type EvidenceExampleId = z.infer<typeof EvidenceExampleIdSchema>;

/** Papel didático da evidência de referência, base das regras determinísticas V-E14-09 e V-E14-10. */
export const EvidenceRoleSchema = z.enum([
  'procedure',
  'execution_sample',
  'planning',
  'exclusion_support',
  'unsupported_claim',
  'additional_planning',
]);
export type EvidenceRole = z.infer<typeof EvidenceRoleSchema>;

export const CriterionIdSchema = z.enum(['C01', 'C02', 'C03', 'C04', 'C05', 'C06']);
export type CriterionId = z.infer<typeof CriterionIdSchema>;

export const QuestionIdSchema = z.enum([
  'AUD14-Q01',
  'AUD14-Q02',
  'AUD14-Q03',
  'AUD14-Q04',
  'AUD14-Q05',
]);
export type QuestionId = z.infer<typeof QuestionIdSchema>;

export const ReviewItemIdSchema = z.enum(['Q-REV01', 'Q-REV02', 'Q-REV03', 'Q-REV04', 'Q-REV05']);
export type ReviewItemId = z.infer<typeof ReviewItemIdSchema>;

const ExplorerEntrySchema = z.strictObject({
  id: z.string().regex(/^EX-/),
  slug: z.string().min(1),
  normativeRef: z.string().regex(/^ISO27001:2022:/),
  kind: z.enum(['clause', 'control']),
  kindLabel: z.string().min(1),
  title: z.string().min(1),
  reference: z.string().min(1),
  edition: z.string().min(1),
  blocks: z.array(BlockSchema).min(1),
  limit: z.string().min(1),
  related: z.array(z.string().regex(/^EX-/)),
});
export type ExplorerEntry = z.infer<typeof ExplorerEntrySchema>;

const FragmentSchema = z.strictObject({
  id: FragmentIdSchema,
  optional: z.boolean(),
  originKind: z.enum(['annex_a', 'additional']),
  normativeItemId: z
    .string()
    .regex(/^ISO27001:2022:/)
    .optional(),
  referenceLabel: z.string().min(1),
  shortTitle: z.string().min(1),
  premise: z.enum(['necessary', 'not_necessary']),
  needBasisRef: FragmentIdSchema,
  text: z.string().min(1),
  expected: z.string().min(1),
});
export type Fragment = z.infer<typeof FragmentSchema>;

const EvidenceExampleSchema = z.strictObject({
  id: EvidenceExampleIdSchema,
  fragmentId: FragmentIdSchema.nullable(),
  role: EvidenceRoleSchema,
  title: z.string().min(1),
  kindLabel: z.string().min(1),
  content: z.string().min(1),
  limitation: z.string().min(1),
});
export type EvidenceExample = z.infer<typeof EvidenceExampleSchema>;

const QuestionSchema = z.strictObject({
  id: QuestionIdSchema,
  text: z.string().min(1),
  guide: z.string().min(1),
  appliesTo: z.enum(['all', 'included', 'implemented', 'excluded']),
});
export type AuditQuestion = z.infer<typeof QuestionSchema>;

export const E14ContentSchema = z.strictObject({
  contentVersion: z.string().min(1),
  step: z.strictObject({
    id: z.literal('E14'),
    title: z.string().min(1),
    references: z.string().min(1),
    advisoryDependency: z.string().regex(/^E\d\d$/),
    exerciseTitle: z.string().min(1),
    exerciseSummary: z.string().min(1),
    activities: z.array(z.string().min(1)).min(1),
    deliverable: z.string().min(1),
    evidence: z.string().min(1),
    completionCriteria: z.string().min(1),
    auditPerspective: z.string().min(1),
    orientation: z.string().min(1),
    limits: z.array(z.string().min(1)).min(1),
    pathway: z.string().min(1),
  }),
  criteria: z
    .array(
      z.strictObject({
        id: CriterionIdSchema,
        label: z.string().min(1),
        description: z.string().min(1),
      }),
    )
    .length(6),
  lesson: z.strictObject({
    id: z.literal('AC-14'),
    version: z.string().min(1),
    title: z.string().min(1),
    objective: z.string().min(1),
    sections: z
      .array(
        z.strictObject({
          id: z.string().regex(/^AC-14\.0[1-9]$/),
          title: z.string().min(1),
          blocks: z.array(BlockSchema).min(1),
        }),
      )
      .min(1),
    reflectionPrompt: z.string().min(1),
  }),
  explorer: z.array(ExplorerEntrySchema).length(3),
  fragments: z.array(FragmentSchema).length(3),
  evidences: z.array(EvidenceExampleSchema).length(6),
  evidenceRule: z.string().min(1),
  lab: z.strictObject({
    id: z.literal('LAB-14'),
    title: z.string().min(1),
    instruction: z.string().min(1),
  }),
  library: z.strictObject({
    id: z.literal('BIB-14-01'),
    version: z.string().min(1),
    title: z.string().min(1),
    summary: z.string().min(1),
    blocks: z.array(BlockSchema).min(1),
  }),
  audit: z.strictObject({
    id: z.literal('AUD-14'),
    title: z.string().min(1),
    objective: z.string().min(1),
    criterionRef: z.string().regex(/^ISO27001:2022:/),
    questions: z.array(QuestionSchema).length(5),
    conclusionGuide: z.string().min(1),
  }),
  reviewChecklist: z
    .array(z.strictObject({ id: ReviewItemIdSchema, text: z.string().min(1) }))
    .length(5),
});
export type E14Content = z.infer<typeof E14ContentSchema>;
