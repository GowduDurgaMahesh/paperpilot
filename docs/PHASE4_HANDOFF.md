# Phase 4 handoff
Source candidate only; not production ready. No paid resources authorized.
## Implemented
Authentication primitives, Google key retrieval, consent registration, rate counters, private project create/read/delete, professor request and administrator-controlled verification schema, owner-authorized read sharing and revocation, cleanup handler, optional frontend login/save/logout.
## Release blockers
- Configure a free Cloudflare account, D1 database and Google OAuth web client; never commit secrets. Set AUTH_RATE_SECRET as a Worker secret. Keep AUTH_ENABLED and PRIVATE_ENABLED false until verified.
- Apply all migrations in a disposable D1 environment and verify triggers, constraints and concurrent requests. Test actual Google login and replay, session expiry, logout, origin rejection and owner isolation. CI SQLite tests are not D1 integration tests.
- Add project listing/editing, professor approval administration with evidence review, profile editing and collaboration UI. No user-facing endpoint may set verified status.
- Fix frontend session lifecycle and consent race conditions before production; add browser integration tests. Configure public VITE_WORKER_URL and VITE_GOOGLE_CLIENT_ID at build time.
- Verify free quotas and abuse protection; rate counters alone cannot prevent quota exhaustion. Resolve existing dependency audit findings.
- Enable GitHub Pages through repository settings only after review. No main merge or deployment in this milestone.
