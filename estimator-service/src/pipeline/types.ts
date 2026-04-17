import { z } from 'zod';

export const VisitSchema = z.object({
  visitId: z.string().min(1),
  patient: z.object({
    first: z.string().min(1),
    last: z.string().min(1),
    dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    memberId: z.string().min(1),
  }),
  payer: z.object({
    payerId: z.string().min(1),
    planType: z.enum(['PPO', 'HMO']),
  }),
  provider: z.object({
    npi: z.string().regex(/^\d{10}$/),
    taxId: z.string().min(1),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
  }),
  service: z.object({
    cptCodes: z.array(z.string().min(1)).nonempty(),
    placeOfService: z.string().min(1),
    dos: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    chargeAmounts: z.record(z.number()).optional(),
  }),
});

export type Visit = z.infer<typeof VisitSchema>;

export type PipelineOutcome =
  | { status: 'skipped'; reason: string; visitId: string }
  | {
      status: 'complete';
      visitId: string;
      coverageId: string;
      estimateId: string;
      totalPatientResponsibility?: number;
    }
  | { status: 'failed'; visitId: string; error: string; stage: string };
