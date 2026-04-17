// Shapes below are scaffolding. Fill in from Availity Patient Cost Estimator
// API schema on developer.availity.com once access is confirmed.

export interface EstimatorRequest {
  coverageId: string;
  payerId: string;
  provider: {
    npi: string;
    taxId: string;
  };
  placeOfService: string;
  dateOfService: string;
  procedures: Array<{
    cpt: string;
    quantity?: number;
    chargeAmount?: number;
    modifiers?: string[];
  }>;
}

export interface EstimateLine {
  cpt: string;
  allowedAmount?: number;
  patientResponsibility?: number;
  copay?: number;
  coinsurance?: number;
  deductibleApplied?: number;
}

export interface EstimatorResponse {
  id: string;
  status: 'complete' | 'partial' | 'failed';
  totalPatientResponsibility?: number;
  lines: EstimateLine[];
  raw?: unknown;
}
