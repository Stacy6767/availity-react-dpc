import { readFile } from 'node:fs/promises';
import { createLogger } from '../logger/index.js';
import { isAllowedPayer } from '../config/payers.js';
import { VisitSchema } from '../pipeline/types.js';

// Validates a visit JSON against the pipeline schema and prints the Availity
// request payloads the pipeline would send, without making any network calls.
// Usage: tsx src/cli/dryRun.ts ./sample-visit.json

async function main() {
  const path = process.argv[2];
  if (!path) {
    console.error('usage: dry-run <path-to-visit.json>');
    process.exit(2);
  }

  const logger = createLogger('info');
  const raw = JSON.parse(await readFile(path, 'utf8'));
  const parsed = VisitSchema.safeParse(raw);
  if (!parsed.success) {
    logger.error({ issues: parsed.error.issues }, 'invalid visit');
    process.exit(1);
  }
  const visit = parsed.data;

  if (!isAllowedPayer(visit.payer.payerId, visit.payer.planType)) {
    logger.warn(
      { payerId: visit.payer.payerId, planType: visit.payer.planType },
      'payer not in allowlist — would skip',
    );
    return;
  }

  const coveragePayload = {
    payerId: visit.payer.payerId,
    provider: visit.provider,
    subscriber: {
      firstName: visit.patient.first,
      lastName: visit.patient.last,
      dob: visit.patient.dob,
      memberId: visit.patient.memberId,
    },
    asOfDate: visit.service.dos,
  };

  const estimatorPayload = {
    coverageId: '<coverageId from Coverages response>',
    payerId: visit.payer.payerId,
    provider: { npi: visit.provider.npi, taxId: visit.provider.taxId },
    placeOfService: visit.service.placeOfService,
    dateOfService: visit.service.dos,
    procedures: visit.service.cptCodes.map((cpt) => ({
      cpt,
      chargeAmount: visit.service.chargeAmounts?.[cpt],
    })),
  };

  console.log('--- Coverages request ---');
  console.log(JSON.stringify(coveragePayload, null, 2));
  console.log('--- Estimator request ---');
  console.log(JSON.stringify(estimatorPayload, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
