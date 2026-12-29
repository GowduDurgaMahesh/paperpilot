# Interview migration decision (proposed, not deployed)

The existing Express service keeps manuscripts and answers in process memory, expires sessions after 30 minutes of inactivity, and requires explicit hosted-AI consent. A Worker isolate-local registry cannot guarantee continuity across requests.

## Options
- Isolate memory: preserves current storage model but may lose sessions without warning.
- Durable database or object storage: improves continuity but changes the existing memory-only promise; do not implement without explicit approval.
- Browser-memory state with authenticated, integrity-protected server-issued continuation: candidate for evaluation. No localStorage, IndexedDB or persistent server storage. Refresh/close may lose progress. Server must bind continuation to verified owner, enforce expiry, validate history, and prevent tampering. Replay and concurrent submissions require a design decision; do not claim single-use guarantees without shared state.
- Existing long-running Express service: retains current model, but process restarts still lose sessions and free hosting availability must be verified.

## Release gates
1. Verify provider terms, free quota, privacy and model availability; no paid fallback.
2. Obtain explicit consent before sending manuscript content to any provider.
3. Verify owner isolation, expiry, deletion semantics, timeout, malformed responses and concurrent answers.
4. Explain session loss and provider retention honestly.
5. Keep the Worker interview gateway fail-closed until these gates pass.

No provider selected, no credentials configured, no external manuscript transmission, no storage-policy changes.
