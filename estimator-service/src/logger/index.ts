import pino from 'pino';

// Redact anything that could be PHI before it reaches the log sink. Add new
// paths here as the pipeline grows — never let a raw request body bypass this.
const REDACT_PATHS = [
  'patient.first',
  'patient.last',
  'patient.dob',
  'patient.memberId',
  'patient.ssn',
  '*.patient.first',
  '*.patient.last',
  '*.patient.dob',
  '*.patient.memberId',
  '*.patient.ssn',
  'req.headers.authorization',
  'req.headers["x-availity-customer-id"]',
];

export function createLogger(level: string) {
  return pino({
    level,
    redact: { paths: REDACT_PATHS, censor: '[REDACTED]' },
    base: { service: 'estimator-service' },
  });
}

export type Logger = ReturnType<typeof createLogger>;
