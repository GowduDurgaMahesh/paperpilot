# Paperpilot hosted API

GitHub Pages uses the paperpilot Supabase Edge Function. Local Express development remains available. The legacy Worker and D1 are retained for rollback only. There is no dual write. Reconcile new projects before any rollback.

The gateway JWT check is off because the function checks the bearer token with Auth before routing private requests. Only OPTIONS and GET /api/health are public. PostgREST receives the same bearer token, with owner filters and row-level security. Only explicit project saves persist text. The document parser reads up to five PDF pages or DOCX main body text within 1 MiB. Analysis runs in memory. Only explicit academic searches call Crossref. Interviews remain disabled.

Run python3 apps/api/cloudflare/generate-fixtures.py and the Deno test command in the frontend workflow before releasing. Keep the embedded analysis modules synchronized with apps/api/src. Run node scripts/check-paperpilot-edge.mjs against the deployed function. Use a signed-in fictional test project to verify save, refresh, edit and deletion in Pages.
