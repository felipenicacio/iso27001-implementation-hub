import { z } from 'zod';
import {
  EvidenceExampleIdSchema,
  FragmentIdSchema,
  QuestionIdSchema,
  ReviewItemIdSchema,
} from '../content/schema.ts';

/**
 * Estado local do exercício E14 (recorte prototype-e14). Limites são propostas de produto do recorte
 * (Notion, E14 seção 6.2 e 10), não exigências da norma.
 */
export const E14_LIMITS = {
  title: 100,
  customControlTitle: 120,
  rationale: 1000,
  evidenceDescription: 1500,
  evidenceContext: 1000,
  note: 1000,
  reflection: 1000,
  linksPerLine: 10,
  lines: 3,
  activeEvidence: 20,
  totalEvidence: 60,
  examinationsPerLine: 10,
  examinationsTotal: 60,
} as const;

const iso = z.iso.datetime();
const revision = z.number().int().min(1);

export const NecessityStateSchema = z.enum(['necessary', 'not_necessary', 'undecided']);
export const NeedBasisSchema = z.enum(['risk', 'obligation', 'reasoned_context']);
export const InclusionStateSchema = z.enum(['included', 'excluded']);
export const ImplementationStateSchema = z.enum([
  'planned',
  'not_implemented',
  'partially_implemented',
  'implemented',
  'unknown',
]);
export const ConclusionKindSchema = z.enum([
  'supported_in_example',
  'insufficient_information',
  'inconsistent_declaration',
]);
export type NecessityState = z.infer<typeof NecessityStateSchema>;
export type NeedBasis = z.infer<typeof NeedBasisSchema>;
export type InclusionState = z.infer<typeof InclusionStateSchema>;
export type ImplementationState = z.infer<typeof ImplementationStateSchema>;
export type ConclusionKind = z.infer<typeof ConclusionKindSchema>;

export const SoALineSchema = z.strictObject({
  id: z.uuid(),
  exampleId: FragmentIdSchema,
  revision,
  status: z.enum(['draft', 'registered']),
  necessityState: NecessityStateSchema,
  necessityRationale: z.string().max(E14_LIMITS.rationale),
  needBasis: NeedBasisSchema.nullable(),
  customControlTitle: z.string().max(E14_LIMITS.customControlTitle),
  inclusionState: InclusionStateSchema.nullable(),
  inclusionRationale: z.string().max(E14_LIMITS.rationale),
  declaredImplementationState: ImplementationStateSchema.nullable(),
  declarationRationale: z.string().max(E14_LIMITS.rationale),
  evidenceLinks: z.array(z.uuid()).max(E14_LIMITS.linksPerLine),
  updatedAt: iso,
});
export type SoALine = z.infer<typeof SoALineSchema>;

const evidenceBase = {
  id: z.uuid(),
  revision,
  status: z.enum(['active', 'removed']),
  analysisNote: z.string().max(E14_LIMITS.note),
  createdAt: iso,
  updatedAt: iso,
};

export const EvidenceSchema = z.discriminatedUnion('originKind', [
  z.strictObject({
    ...evidenceBase,
    originKind: z.literal('authorized_example'),
    exampleRef: EvidenceExampleIdSchema,
  }),
  z.strictObject({
    ...evidenceBase,
    originKind: z.literal('synthetic_record'),
    title: z.string().min(1).max(E14_LIMITS.title),
    description: z.string().min(1).max(E14_LIMITS.evidenceDescription),
    contextAndLimitation: z.string().min(1).max(E14_LIMITS.evidenceContext),
  }),
]);
export type Evidence = z.infer<typeof EvidenceSchema>;

export const ExaminationSchema = z.strictObject({
  id: z.uuid(),
  lineId: z.uuid(),
  lineRevision: revision,
  method: z.literal('documentary'),
  criterionRef: z.string().min(1),
  evidenceRefs: z
    .array(z.strictObject({ evidenceId: z.uuid(), revision }))
    .max(E14_LIMITS.linksPerLine),
  reviewItems: z
    .array(
      z.strictObject({
        questionId: QuestionIdSchema,
        answer: z.enum(['sufficient', 'insufficient']),
      }),
    )
    .max(5),
  conclusionKind: ConclusionKindSchema,
  rationale: z.string().min(1).max(E14_LIMITS.rationale),
  limitations: z.string().min(1).max(E14_LIMITS.rationale),
  followUp: z.string().max(E14_LIMITS.rationale),
  examinedAt: iso,
});
export type Examination = z.infer<typeof ExaminationSchema>;

export const ReviewConfirmationSchema = z.strictObject({
  itemId: ReviewItemIdSchema,
  basis: z.string().min(1).max(4000),
  method: z.literal('self_review'),
  confirmedAt: iso,
});
export type ReviewConfirmation = z.infer<typeof ReviewConfirmationSchema>;

export const DeliverableSchema = z.strictObject({
  id: z.uuid(),
  title: z.string().min(1).max(E14_LIMITS.title),
  createdAt: iso,
  updatedAt: iso,
  lines: z.array(SoALineSchema).max(E14_LIMITS.lines),
  reviewConfirmations: z.array(ReviewConfirmationSchema).max(5),
});
export type Deliverable = z.infer<typeof DeliverableSchema>;

export const E14StateSchema = z.strictObject({
  reading: z.strictObject({ done: z.boolean(), at: iso.optional() }),
  reflection: z
    .strictObject({
      text: z.string().max(E14_LIMITS.reflection),
      confirmed: z.boolean(),
      updatedAt: iso,
      confirmedAt: iso.optional(),
    })
    .nullable(),
  deliverable: DeliverableSchema.nullable(),
  evidence: z.array(EvidenceSchema).max(E14_LIMITS.totalEvidence),
  examinations: z.array(ExaminationSchema).max(E14_LIMITS.examinationsTotal),
  completion: z.strictObject({ confirmedAt: iso, basis: z.string().min(1).max(8000) }).nullable(),
});
export type E14State = z.infer<typeof E14StateSchema>;

export function emptyE14State(): E14State {
  return {
    reading: { done: false },
    reflection: null,
    deliverable: null,
    evidence: [],
    examinations: [],
    completion: null,
  };
}
