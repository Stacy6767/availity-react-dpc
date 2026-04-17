import { loadConfig } from './config/index.js';
import { createLogger } from './logger/index.js';
import { AvailityClient } from './auth/availityClient.js';
import { CoveragesClient } from './coverages/client.js';
import { EstimatorClient } from './estimator/client.js';
import { FileOutputWriter } from './output/index.js';
import { Pipeline } from './pipeline/index.js';
import { HttpTrigger } from './trigger/http.js';

async function main() {
  const config = loadConfig();
  const logger = createLogger(config.logLevel);

  const availity = new AvailityClient(config, logger);
  const coverages = new CoveragesClient(availity, logger);
  const estimator = new EstimatorClient(availity, logger);
  const output = new FileOutputWriter(config.outputDir);

  const pipeline = new Pipeline({
    coverages,
    estimator,
    output,
    logger,
    dryRun: config.dryRun,
  });

  const trigger = new HttpTrigger({
    host: config.httpHost,
    port: config.httpPort,
    logger,
  });

  await trigger.start((visit) => pipeline.run(visit));

  const shutdown = async () => {
    logger.info('shutting down');
    await trigger.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('fatal startup error', err);
  process.exit(1);
});
