# estimator-service

Automates Availity Patient Cost Estimator for **Florida BCBS PPO/HMO** visits. Feeds from a Medisoft agentic workflow (or any caller that can POST a visit JSON), drives the Availity Coverages API to create an Eligibility & Benefits record, then calls Availity Patient Cost Estimator and writes the result out for staff.

## Status

Scaffolded, typechecks clean, 9 unit tests pass against mocked Availity clients. **Availity endpoint paths and request/response field names are placeholders** — confirm them against the Availity Developer Portal docs for your tenant before sending real traffic.

## HIPAA

- Runs on the staff workstation (already covered under clinic security policy) or lift-and-shift into an Azure Container App/Function inside your BAA tenant — same code either way.
- Availity API usage must be under your executed Availity BAA.
- Logger redacts patient name, DOB, member ID, and bearer tokens by default (see `src/logger/index.ts`). Add more redact paths if you extend the payload.
- `.env` and `output/` are gitignored.

## Prerequisites

- Node 20+
- Availity Developer Portal account provisioned for **both** the Coverages product and the Patient Cost Estimator product (separate entitlements).
- `AVAILITY_CLIENT_ID` / `AVAILITY_CLIENT_SECRET` from that portal.

## Install

```bash
cd estimator-service
npm install
cp .env.example .env   # fill in values, never commit
```

## Run

```bash
npm run dev      # watches src/, starts HTTP trigger on 127.0.0.1:8787
npm run build    # produce dist/
npm start        # run compiled dist/
```

### POST a visit

```bash
curl -sX POST http://127.0.0.1:8787/visits \
  -H 'Content-Type: application/json' \
  -d @tests/fixtures/visit-sample.json | jq
```

Outcome shapes: `{ status: "complete" | "skipped" | "failed", ... }`. Complete runs write `output/estimate-<visitId>.json`.

### Dry run (no PHI leaves the box)

```bash
npx tsx src/cli/dryRun.ts tests/fixtures/visit-sample.json
```

Prints the exact Coverages + Estimator request bodies the pipeline would send. Use this when tuning the Medisoft → visit JSON mapping.

## Test

```bash
npm test
```

Unit tests mock the Availity HTTP layer and exercise: payer allowlist, dry-run, happy path, inactive-coverage failure, estimator failure.

## Layout

```
src/
  config/       loadConfig(), payer allowlist (BCBSFL PPO/HMO)
  auth/         AvailityClient — OAuth2 client-credentials + token cache
  coverages/    CoveragesClient, types
  estimator/    EstimatorClient, types
  pipeline/     Pipeline orchestrator, Visit zod schema
  trigger/      Pluggable trigger interface; HttpTrigger (Fastify)
  output/       FileOutputWriter
  logger/       pino with PHI redaction
  cli/          dryRun.ts
tests/
  fixtures/     visit-sample, coverage-sample, estimate-sample
  payers.test.ts
  pipeline.test.ts
```

## Adding another trigger

Implement `Trigger` in `src/trigger/index.ts` and wire it in `src/index.ts`. Examples:

- **File-watcher**: `chokidar` on a drop folder, read JSON, call pipeline.
- **DB poller**: query a Medisoft staging table, mark rows processed after pipeline completes.

## TODOs before going live

1. Verify `COVERAGES_PATH` in `src/coverages/client.ts` and `ESTIMATOR_PATH` in `src/estimator/client.ts` against the Availity Developer Portal API docs.
2. Fill in real field names in `src/coverages/types.ts` and `src/estimator/types.ts` from the Availity schemas.
3. Replace `.env`-based secret storage with Windows Credential Manager (workstation) or Azure Key Vault (if hosted).
4. Record 5–10 real BCBS FL sandbox responses and add them as fixtures for regression tests.
5. Run in shadow mode for a week — compute estimates automatically, but keep manual flow live — and diff results before cutover.

## References

- `Availity/sdk-js` — reference implementation for Availity OAuth flow.
- Availity Developer Portal: https://developer.availity.com (access required for API specs).
