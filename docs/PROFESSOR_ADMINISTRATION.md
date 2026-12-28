# Professor administration
Only an authorized D1 operator may decide verification. No public approval API or client role claim is trusted. Before approval, independently verify institutional affiliation using official institutional contact channels and record the decision in a private operator-controlled record. Do not upload identity documents to the public repository.
Inspect pending requests with:
```sql
SELECT v.profile_id,p.full_name,p.institution,v.requested_at FROM professor_verifications v JOIN profiles p ON p.id=v.profile_id WHERE v.status='pending';
```
Use a bound profile ID in an operator-controlled statement:
```sql
UPDATE professor_verifications SET status='verified' WHERE profile_id=? AND status='pending';
```
Reject or withdraw verification with a bound profile ID:
```sql
UPDATE professor_verifications SET status='rejected' WHERE profile_id=? AND status IN ('pending','verified');
```
Migration 0006 records status transitions and removes previous shares on withdrawal. Verify one affected row. A new grant of sharing requires fresh owner consent. This is a manual administrative procedure, not an automated evidence-review system. Operator identity and evidence are not stored in the decision table; maintain private operator records. Do not execute these commands against real accounts until the disposable D1 integration tests pass.
