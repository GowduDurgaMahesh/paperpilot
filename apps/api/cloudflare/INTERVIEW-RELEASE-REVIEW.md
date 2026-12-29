# Interview migration release review
Baseline: CI run 166, all 11 jobs passed using fictional data and local services.
## Verified locally
Authenticated lifecycle, owner binding, signed state, atomic revision claims, replay rejection, deletion, strict schemas, bounded excerpts, capacity, expiry cleanup, consent freshness and injected quota rejection.
## Changes in this review
Skip inference at answer 100. Avoid redundant lease release after successful commit; failed release expires after 30 seconds. Regression verification pending.
## Release blockers
- Production backend deliberately mounts disabled gateway; no live provider.
- Verify real Supabase authentication and production signing secrets, rotation and separation.
- Client consent timestamp is not proof of server-observed consent. Implement authenticated server-issued consent bound to user, provider and policy; renewal/revocation UX.
- Quota callback is not a real provider budget. Verify free-only account/model, token bounds, atomic usage budget, no paid fallback, privacy/retention terms and logging configuration.
- Activate approved metadata-only D1 migration and scheduled cleanup only with explicit deployment approval.
- Browser memory only; no persistent manuscript, answers, state or tokens. Explain refresh loss and partial excerpt coverage.
- Align frontend/API contracts; current disabled gateway expects boolean consent whereas shared contract uses structured consent.
- Bound UTF-8 request bytes and JSON escaping; valid large state may exceed HTTP cap. Test realistic long documents.
- Lease expiry prevents duplicate commits, not exactly-once remote inference. Lost response after commit can require restart; no persistent response recovery.
- Add rate limits for repeated starts, invalid consent and failed calls; capacity alone is insufficient.
- Test provider timeout, prompt injection resistance, output safety and model-specific token limits before activation.
- Local fixture keys and authentication must never be deployed.
No production changes or live inference authorized by this review.
