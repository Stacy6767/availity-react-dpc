import type { AvailityClient } from '../auth/availityClient.js';
import type { Logger } from '../logger/index.js';
import type { EstimatorRequest, EstimatorResponse } from './types.js';

const ESTIMATOR_PATH = '/availity/v1/patient-cost-estimator/estimates';

export class EstimatorClient {
  constructor(
    private readonly client: AvailityClient,
    private readonly logger: Logger,
  ) {}

  async create(req: EstimatorRequest): Promise<EstimatorResponse> {
    this.logger.debug(
      { payerId: req.payerId, coverageId: req.coverageId },
      'estimator.create',
    );
    const { data } = await this.client.request<EstimatorResponse>({
      method: 'POST',
      url: ESTIMATOR_PATH,
      data: req,
      headers: { 'Content-Type': 'application/json' },
    });
    return data;
  }
}
