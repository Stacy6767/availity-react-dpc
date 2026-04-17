export type PlanType = 'PPO' | 'HMO';

export interface AllowedPayer {
  payerId: string;
  name: string;
  planTypes: PlanType[];
}

// Only these payer/plan combinations may be submitted to Availity Patient Cost
// Estimator today. The payerId is the value Medisoft emits for the visit's
// primary insurance. Verify each id against the Availity payer list before
// enabling a new entry.
export const ALLOWED_PAYERS: AllowedPayer[] = [
  { payerId: 'BCBSFL', name: 'Florida Blue', planTypes: ['PPO', 'HMO'] },
];

export function isAllowedPayer(payerId: string, planType: PlanType): boolean {
  const entry = ALLOWED_PAYERS.find(
    (p) => p.payerId.toUpperCase() === payerId.toUpperCase(),
  );
  return !!entry && entry.planTypes.includes(planType);
}
