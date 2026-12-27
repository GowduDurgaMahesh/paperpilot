# Paperpilot: feature verification register

This register describes implemented behavior that was inspected in source. An endpoint existing does not automatically mean it has passed end-to-end tests. Update the status only after automated checks and appropriate manual verification.

## Verified from the current repository source

| Capability | Current implementation | Verification required |
| --- | --- | --- |
| PDF/DOCX text ingestion | In-memory upload, input-type checks, PDF page cap, DOCX archive safeguards; no OCR | Negative/positive extraction tests, scanned PDFs, multi-column docs |
| Document structure | Deterministic section-heading detection | Tests for varied academic templates and false positives |
| Research quality | Text heuristics and evidence excerpts | Tests and expert review; no scientific-quality score |
| Research-gap candidates | Explicit-phrase pattern matching, not literature verification | Tests for misses/false positives |
| Academic search | Crossref metadata query | Controlled upstream-error and network tests; metadata is not evidence of claim truth |
| Citation consistency | Numbered in-text/reference matching | Numbered/unsupported-style tests |
| Citation-style checks | Numbered-reference heuristics only | Tests, output limitations; not complete APA/IEEE validation |
| Research question | Input validation only | Interaction and boundary tests |
| Interview service | Session lifecycle exists; live provider is null | Consent UX and a real configured provider; do not claim operational AI |
| Unified manuscript review API | Bundles five deterministic checks over the same input | CI tests and frontend integration |
| User profile, settings and projects | Local preview UI where present | Account-backed storage, auth/permissions, retention, and reload testing |

## Not yet implemented or independently verified

- A literature-verified novelty assessment or defensible originality score.
- Source-backed plagiarism/similarity comparison and properly qualified AI-writing analysis.
- External evidence-based claim verification/fact checking.
- Authenticated private project persistence, collaborator roles, professor verification or audit trail.
- An end-to-end guided paper-writing and revision workflow with trusted source provenance.
- Full citation style validation, formatted document export, and publication-readiness evaluation.
- Accessibility/responsive visual checks for the user's newer **local** UI. GitHub's remote frontend is older and cannot represent unpushed local changes.

## Feature delivery order

1. **Foundation**: clean-install reproducibility, test suite, CI and dependency security.
2. **Ingestion**: PDF/DOCX behavior, extraction edge cases, and diagnostics.
3. **Guided preparation**: idea intake, consent, research question/objectives and persistent draft state.
4. **Research discovery**: metadata, citation source traceability and explicit coverage (metadata/abstract/full text).
5. **Analysis**: separate structure, quality, gap and citation checks with evidence and limits.
6. **Evidence-dependent features**: novelty, similarity and fact-checking only when sources and methods support conclusions.
7. **Research drafting/export**: outline, revision history, reference export, complete documents.
8. **Security & collaboration**: verified roles, RLS, deletion, audit trail and server-side authorization.
9. **UI integration**: align every visible state to a validated backend feature and test keyboard/mobile flows.
10. **Release review**: full test matrix, dependency audit, safety/privacy documentation, user acceptance.

## Invariants

- Manuscripts are private by default; do not upload real documents to a public repository or CI fixture.
- Do not store service keys or secrets in GitHub, client bundles or test logs.
- Never generate unverifiable plagiarism percentages, AI-generation percentages, novelty percentages, or readiness scores.
- Differentiate *metadata located*, *abstract reviewed*, and *full text reviewed*.
- Prefer actionable error states over fictitious success. A missing hosted model must return unavailable, not simulated results.
- Work on a feature branch and require review + CI before merge to main.
