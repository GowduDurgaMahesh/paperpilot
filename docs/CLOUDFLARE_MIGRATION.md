# Cloudflare migration

Approved architecture: GitHub Pages frontend, Workers API, D1 database. Preserve browser extraction and five analysis engines, Express fallback and historical PostgreSQL migrations.

## Free-only gates
Workers Free: 100,000 requests/day, 10 ms CPU/invocation. D1 Free: 10 databases, 5 GB aggregate storage, 5 million rows read/day, 100,000 rows written/day. Verify account plan and remaining quota before provisioning. No paid upgrades, paid add-ons, automatic deployment or billing changes. Stop on quota exhaustion. Sources: https://developers.cloudflare.com/workers/platform/pricing/ and https://developers.cloudflare.com/d1/platform/pricing/ (reviewed 2026-12-27).

## Security design
D1 is SQLite, not PostgreSQL; no Supabase RLS or Auth. All private access must be mediated by Workers with verified identity and owner-scoped prepared statements. Deny by default. Never trust client role, owner, verified or score fields. Explicit save consent; no manuscript text in logs. Restrict CORS to configured frontend origin, but never treat CORS as authorization. Choose and test an identity provider before exposing private routes. No secrets in GitHub source or frontend bundles.

## Sequence
1. Confirm account Free plan and available quota; local development can proceed without cloud credentials.
2. Add separate D1 schema and local isolation/constraint tests.
3. Add Workers API with health route and fail-closed private routes.
4. Integrate verified authentication and explicit project saves.
5. Add server-controlled professor verification and consent-based collaboration.
6. Test browser, API, authorization, quotas and dependency security before publication.

Account access unavailable in current connector session; no remote resources created. No production deployment authorized by this document.
