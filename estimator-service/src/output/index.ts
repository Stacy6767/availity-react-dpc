import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { EstimatorResponse } from '../estimator/types.js';
import type { Visit } from '../pipeline/types.js';

export interface OutputWriter {
  write(visit: Visit, estimate: EstimatorResponse): Promise<void>;
}

export class FileOutputWriter implements OutputWriter {
  constructor(private readonly dir: string) {}

  async write(visit: Visit, estimate: EstimatorResponse): Promise<void> {
    await mkdir(this.dir, { recursive: true });
    const file = join(this.dir, `estimate-${visit.visitId}.json`);
    const payload = {
      visitId: visit.visitId,
      dos: visit.service.dos,
      payerId: visit.payer.payerId,
      planType: visit.payer.planType,
      estimate,
      generatedAt: new Date().toISOString(),
    };
    await writeFile(file, JSON.stringify(payload, null, 2), 'utf8');
  }
}
