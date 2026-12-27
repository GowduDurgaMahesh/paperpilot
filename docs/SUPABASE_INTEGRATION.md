# Supabase integration readiness

Static review of the three existing migrations; not a live database audit.

## Existing foundation
Six RLS-enabled tables: profiles, projects, citations, quality_metrics, research_gaps, audit_logs. The authorization migration defines 19 policies, owner-scoped project CRUD, child-row ownership checks and client read-only audit logs. Profile provisioning uses an auth trigger with revoked client execution privileges. The hardening migration adds constraints and indexes.

## Release blockers
- Table-wide profile UPDATE permits editing the profile email independently of Auth. Restrict editable columns and treat Auth identity as authoritative.
- Client project writes include readiness_score and status; citation writes include verified; quality_metrics allows client-generated scores. These are not trusted verification signals. Restrict privileged fields and do not display them as validated results.
- No student/professor role or verification workflow exists in these migrations. Design server-controlled verification and explicit sharing before enabling collaboration.
- Existing gap impact defaults are not literature verification.
- Confirm actual project identity, migration history, grants, policies and advisors before applying changes. Test with two distinct fictional authenticated users and an anonymous session in a disposable database.
- No automatic manuscript persistence. Explicit save consent; private by default. Never expose service-role or secret keys in the frontend.
- Keep local analysis available independently of authentication. Use only a publishable key and project URL for browser configuration; fail safely when absent.
- Verify free-tier eligibility before provisioning or deployment. No paid fallback.

## Sequence
1. Confirm target project and current schema read-only.
2. Design and test least-privilege grants and verification model in disposable environment.
3. Integrate authentication and explicit private project saves.
4. Test cross-account isolation, deletion and session behavior.
5. Add professor verification and consent-based sharing only after authorization tests pass.

No database changes are authorized by this document.
