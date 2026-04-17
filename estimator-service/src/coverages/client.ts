import type { AvailityClient } from '../auth/availityClient.js';
import type { Logger } from '../logger/index.js';
import type { CoverageRequest, CoverageResponse } from './types.js';

// Endpoint path is the one documented under Coverages v1 on developer.availity.com.
// Confirm the exact path + query params for your tenant before going live.
const COVERAGES_PATH = '/availity/v1/coverages';

export class CoveragesClient {
  constructor(
    private readonly client: AvailityClient,
    private readonly logger: Logger,
  ) {}

  async create(req: CoverageRequest): Promise<CoverageResponse> {
    this.logger.debug({ payerId: req.payerId }, 'coverages.create');
    const { data } = await this.client.request<CoverageResponse>({
      method: 'POST',
      url: COVERAGES_PATH,
      data: req,
      headers: { 'Content-Type': 'application/json' },
    });
    return data;
  }
}
