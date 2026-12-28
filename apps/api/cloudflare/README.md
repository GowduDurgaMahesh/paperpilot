# Phase 4 isolated smoke test

Not a replacement for the Express API. Run `node --test apps/api/cloudflare/worker.test.mjs` from the repository root (Node 22+). A future non-production Worker must bind a separate test D1 database as `DB`. No production deployment or migration is authorized by this scaffold. The health endpoint runs SELECT 1 only. Existing research routes, authentication, CORS, upload limits and D1 persistence must be migrated and verified before deployment.
