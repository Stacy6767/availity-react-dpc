import type { PipelineOutcome, Visit } from '../pipeline/types.js';

export interface Trigger {
  start(handler: (visit: Visit) => Promise<PipelineOutcome>): Promise<void>;
  stop(): Promise<void>;
}
