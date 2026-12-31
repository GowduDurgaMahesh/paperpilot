# Phase 15 — Restore a reference shortlist

Download RIS before leaving the workspace. In Reference shortlist, open Import RIS references and select the file or paste RIS text. Preview the entries and add selected records. Duplicate records stay unchanged. The 50-source limit applies across searches and imports.

The importer handles Paperpilot's UTF-8 export and common single-line RIS metadata tags. It accepts up to 1 MiB and 250 complete records per batch. Unsupported fields, abstracts and notes are excluded. Text lists cannot restore structured metadata.

File parsing and merging are local. Imported entries have no Crossref provider identity. Checking an imported DOI needs a separate public lookup or matching live search result. Avoid sending private identifiers.

Run node --experimental-strip-types scripts/check-ris.mjs and npm run check before release.