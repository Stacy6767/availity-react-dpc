import Fastify, { FastifyInstance } from 'fastify';
import type { Logger } from '../logger/index.js';
import type { PipelineOutcome, Visit } from '../pipeline/types.js';
import { VisitSchema } from '../pipeline/types.js';
import type { Trigger } from './index.js';

export interface HttpTriggerOptions {
  host: string;
  port: number;
  logger: Logger;
}

export class HttpTrigger implements Trigger {
  private server: FastifyInstance | null = null;

  constructor(private readonly opts: HttpTriggerOptions) {}

  async start(
    handler: (visit: Visit) => Promise<PipelineOutcome>,
  ): Promise<void> {
    const server = Fastify({ logger: false });

    server.get('/health', async () => ({ ok: true }));

    server.post('/visits', async (req, reply) => {
      const parsed = VisitSchema.safeParse(req.body);
      if (!parsed.success) {
        reply.code(400);
        return { error: 'invalid visit', issues: parsed.error.issues };
      }
      const outcome = await handler(parsed.data);
      if (outcome.status === 'failed') reply.code(502);
      return outcome;
    });

    await server.listen({ host: this.opts.host, port: this.opts.port });
    this.opts.logger.info(
      { host: this.opts.host, port: this.opts.port },
      'http trigger listening',
    );
    this.server = server;
  }

  async stop(): Promise<void> {
    await this.server?.close();
    this.server = null;
  }
}
