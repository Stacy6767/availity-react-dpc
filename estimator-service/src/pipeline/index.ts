import type { Logger } from '../logger/index.js';
import { isAllowedPayer } from '../config/payers.js';
import type { CoveragesClient } from '../coverages/client.js';
import type { EstimatorClient } from '../estimator/client.js';
import type { OutputWriter } from '../output/index.js';
import type { PipelineOutcome, Visit } from './types.js';

export interface PipelineDeps {
  coverages: CoveragesClient;
  estimator: EstimatorClient;
  output: OutputWriter;
  logger: Logger;
  dryRun: boolean;
}

export class Pipeline {
  constructor(private readonly deps: PipelineDeps) {}

  async run(visit: Visit): Promise<PipelineOutcome> {
    const { logger, dryRun } = this.deps;

    if (!isAllowedPayer(visit.payer.payerId, visit.payer.planType)) {
      logger.info(
        { visitId: visit.visitId, payerId: visit.payer.payerId },
        'skip: payer not in allowlist',
      );
      return {
        status: 'skipped',
        reason: `payer ${visit.payer.payerId} ${visit.payer.planType} not in allowlist`,
        visitId: visit.visitId,
      };
    }

    if (dryRun) {
      logger.info({ visitId: visit.visitId }, 'dry-run: would call Availity');
      return {
        status: 'skipped',
        reason: 'dry-run',
        visitId: visit.visitId,
      };
    }

    let coverageId: string;
    try {
      const coverage = await this.deps.coverages.create({
        payerId: visit.payer.payerId,
        provider: {
          npi: visit.provider.npi,
          taxId: visit.provider.taxId,
          firstName: visit.provider.firstName,
          lastName: visit.provider.lastName,
        },
        subscriber: {
          firstName: visit.patient.first,
          lastName: visit.patient.last,
          dob: visit.patient.dob,
          memberId: visit.patient.memberId,
        },
        asOfDate: visit.service.dos,
      });
      coverageId = coverage.id;
      if (coverage.status !== 'active') {
        return {
          status: 'failed',
          visitId: visit.visitId,
          stage: 'coverages',
          error: `coverage status ${coverage.status}`,
        };
      }
    } catch (err) {
      return {
        status: 'failed',
        visitId: visit.visitId,
        stage: 'coverages',
        error: errorMessage(err),
      };
    }

    try {
      const estimate = await this.deps.estimator.create({
        coverageId,
        payerId: visit.payer.payerId,
        provider: { npi: visit.provider.npi, taxId: visit.provider.taxId },
        placeOfService: visit.service.placeOfService,
        dateOfService: visit.service.dos,
        procedures: visit.service.cptCodes.map((cpt) => ({
          cpt,
          chargeAmount: visit.service.chargeAmounts?.[cpt],
        })),
      });

      await this.deps.output.write(visit, estimate);

      return {
        status: 'complete',
        visitId: visit.visitId,
        coverageId,
        estimateId: estimate.id,
        totalPatientResponsibility: estimate.totalPatientResponsibility,
      };
    } catch (err) {
      return {
        status: 'failed',
        visitId: visit.visitId,
        stage: 'estimator',
        error: errorMessage(err),
      };
    }
  }
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}
