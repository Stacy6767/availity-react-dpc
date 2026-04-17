import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  availityBaseUrl: z.string().url(),
  availityTokenUrl: z.string().url(),
  availityClientId: z.string().min(1),
  availityClientSecret: z.string().min(1),
  availityScope: z.string().min(1),
  httpPort: z.coerce.number().int().positive(),
  httpHost: z.string().min(1),
  outputDir: z.string().min(1),
  dryRun: z
    .string()
    .optional()
    .transform((v) => v === 'true' || v === '1'),
  logLevel: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']),
});

export type Config = z.infer<typeof schema>;

export function loadConfig(): Config {
  return schema.parse({
    availityBaseUrl: process.env.AVAILITY_BASE_URL,
    availityTokenUrl: process.env.AVAILITY_TOKEN_URL,
    availityClientId: process.env.AVAILITY_CLIENT_ID,
    availityClientSecret: process.env.AVAILITY_CLIENT_SECRET,
    availityScope: process.env.AVAILITY_SCOPE ?? 'hipaa',
    httpPort: process.env.HTTP_PORT ?? '8787',
    httpHost: process.env.HTTP_HOST ?? '127.0.0.1',
    outputDir: process.env.OUTPUT_DIR ?? './output',
    dryRun: process.env.DRY_RUN,
    logLevel: (process.env.LOG_LEVEL as Config['logLevel']) ?? 'info',
  });
}
