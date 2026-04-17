// Shapes below are minimal scaffolding. Fill fields in from the Availity
// Coverages API schema on developer.availity.com once access is confirmed.

export interface CoverageRequest {
  payerId: string;
  provider: {
    npi: string;
    taxId: string;
    firstName?: string;
    lastName?: string;
  };
  subscriber: {
    firstName: string;
    lastName: string;
    dob: string;
    memberId: string;
  };
  asOfDate: string;
  serviceTypes?: string[];
}

export interface CoverageResponse {
  id: string;
  status: 'active' | 'inactive' | 'unknown';
  payerId: string;
  plan?: {
    name?: string;
    groupNumber?: string;
    planType?: 'PPO' | 'HMO' | 'OTHER';
  };
  benefits: CoverageBenefit[];
  raw?: unknown;
}

export interface CoverageBenefit {
  serviceType: string;
  networkTier: 'in' | 'out' | 'unknown';
  copay?: number;
  coinsurance?: number;
  deductible?: {
    total?: number;
    remaining?: number;
  };
  outOfPocket?: {
    total?: number;
    remaining?: number;
  };
}
