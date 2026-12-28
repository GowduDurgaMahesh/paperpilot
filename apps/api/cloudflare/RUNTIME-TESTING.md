# Local runtime verification

Use a reviewed, pinned Wrangler installation. From this directory run:
`wrangler dev --local --config wrangler.local.toml --ip 127.0.0.1`

The database ID is a placeholder for local emulation only. Do not use --remote or deploy. Request /api/health and expect HTTP 200 with database reachable. POST must return 405; unknown routes 404. Stop the process after testing.

This configuration covers only the smoke Worker. Authentication and project modules remain isolated; the research API and PDF/DOCX processing are not migrated. No production database or credentials are required. Local runtime verification remains pending until executed.
