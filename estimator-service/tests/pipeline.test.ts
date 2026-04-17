import { describe, expect, it, vi } from 'vitest';
import { readFile } from 'node:fs/promises';
import { Pipeline } from '../src/pipeline/index.js';
import { VisitSchema } from '../src/pipeline/types.js';
import type { CoveragesClient } from '../src/coverages/client.js';
import type { EstimatorClient } from '../src/estimator/client.js';
import type { OutputWriter } from '../src/output/index.js';

const silentLogger: any = {
  info: () => {},
  debug: () => {},
  warn: () => {},
  error: () => {},
  child: () => silentLogger,
};

async function loadVisit() {
  const raw = JSON.parse(
    await readFile(new URL('./fixtures/visit-sample.json', import.meta.url), 'utf8'),
  );
  return VisitSchema.parse(raw);
}

async function loadJson<T>(name: string): Promise<T> {
  return JSON.parse(
    await readFile(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'),
  );
}

describe('Pipeline', () => {
  it('skips visits whose payer is not in the allowlist', async () => {
    const visit = await loadVisit();
    visit.payer.payerId = 'AETNA';

    const coverages = { create: vi.fn() } as unknown as CoveragesClient;
    const estimator = { create: vi.fn() } as unknown as EstimatorClient;
    const output: OutputWriter = { write: vi.fn().mockResolvedValue(undefined) };

    const pipeline = new Pipeline({
      coverages,
      estimator,
      output,
      logger: silentLogger,
      dryRun: false,
    });

    const outcome = await pipeline.run(visit);
    expect(outcome.status).toBe('skipped');
    expect(coverages.create).not.toHaveBeenCalled();
    expect(estimator.create).not.toHaveBeenCalled();
  });

  it('short-circuits in dry-run mode', async () => {
    const visit = await loadVisit();
    const coverages = { create: vi.fn() } as unknown as CoveragesClient;
    const estimator = { create: vi.fn() } as unknown as EstimatorClient;
    const output: OutputWriter = { write: vi.fn().mockResolvedValue(undefined) };

    const pipeline = new Pipeline({
      coverages,
      estimator,
      output,
      logger: silentLogger,
      dryRun: true,
    });

    const outcome = await pipeline.run(visit);
    expect(outcome.status).toBe('skipped');
    if (outcome.status === 'skipped') expect(outcome.reason).toBe('dry-run');
  });

  it('creates coverage and estimate for allowed payer', async () => {
    const visit = await loadVisit();
    const coverageFixture = await loadJson<any>('coverage-sample.json');
    const estimateFixture = await loadJson<any>('estimate-sample.json');

    const coverages = {
      create: vi.fn().mockResolvedValue(coverageFixture),
    } as unknown as CoveragesClient;
    const estimator = {
      create: vi.fn().mockResolvedValue(estimateFixture),
    } as unknown as EstimatorClient;
    const output: OutputWriter = { write: vi.fn().mockResolvedValue(undefined) };

    const pipeline = new Pipeline({
      coverages,
      estimator,
      output,
      logger: silentLogger,
      dryRun: false,
    });

    const outcome = await pipeline.run(visit);
    expect(outcome.status).toBe('complete');
    if (outcome.status === 'complete') {
      expect(outcome.coverageId).toBe('cov-abc-123');
      expect(outcome.estimateId).toBe('est-xyz-789');
      expect(outcome.totalPatientResponsibility).toBe(65.5);
    }
    expect(output.write).toHaveBeenCalledOnce();
  });

  it('fails at coverages stage when coverage is not active', async () => {
    const visit = await loadVisit();
    const coverages = {
      create: vi.fn().mockResolvedValue({
        id: 'cov-x',
        status: 'inactive',
        payerId: 'BCBSFL',
        benefits: [],
      }),
    } as unknown as CoveragesClient;
    const estimator = { create: vi.fn() } as unknown as EstimatorClient;
    const output: OutputWriter = { write: vi.fn().mockResolvedValue(undefined) };

    const pipeline = new Pipeline({
      coverages,
      estimator,
      output,
      logger: silentLogger,
      dryRun: false,
    });

    const outcome = await pipeline.run(visit);
    expect(outcome.status).toBe('failed');
    if (outcome.status === 'failed') expect(outcome.stage).toBe('coverages');
    expect(estimator.create).not.toHaveBeenCalled();
  });

  it('reports estimator failures without crashing', async () => {
    const visit = await loadVisit();
    const coverageFixture = await loadJson<any>('coverage-sample.json');

    const coverages = {
      create: vi.fn().mockResolvedValue(coverageFixture),
    } as unknown as CoveragesClient;
    const estimator = {
      create: vi.fn().mockRejectedValue(new Error('502 bad gateway')),
    } as unknown as EstimatorClient;
    const output: OutputWriter = { write: vi.fn().mockResolvedValue(undefined) };

    const pipeline = new Pipeline({
      coverages,
      estimator,
      output,
      logger: silentLogger,
      dryRun: false,
    });

    const outcome = await pipeline.run(visit);
    expect(outcome.status).toBe('failed');
    if (outcome.status === 'failed') {
      expect(outcome.stage).toBe('estimator');
      expect(outcome.error).toContain('502');
    }
  });
});
