# Professor review

Proposed feature only. Production authorization is pending. This branch does not install the database objects.

An author chooses one saved timestamp from up to 100 recent projects. Checking a professor code reveals the approved email and institution. The separate Share button creates one immutable copy containing the title, abstract and manuscript, visible in that professor's inbox. No public URLs or notifications. No author email or interview data is included. A maximum of ten active shares is allowed per author.

Revocation removes the snapshot, as does deletion of the original project or removal of faculty verification. A recipient who has already read or copied a document cannot be made to forget it. Open views close after five minutes or when the tab is hidden. Refresh reviews to check for new or revoked items.

## Reviewer setup

Only a trusted database operator can provision a reviewer. Verify identity independently, then use the confirmed Auth user UUID in the SQL editor.

    insert into private.pp_reviewers(account) values ('<verified-reviewer-uuid>');

Remove reviewer privileges with

    delete from private.pp_reviewers where account='<verified-reviewer-uuid>';

No account receives privileges by default. An administrator cannot approve their own application. Verify the exact email and faculty role against an independently located official directory before approving. The academic suffix filter is an initial screen only. Submitted directory addresses are displayed as plain text.

## Testing

Run supabase/tests/professor_review.sql as database owner in a single transaction against a test instance. It creates fictional users, checks access and revocation and rolls back. Confirm the browser roles separately before onboarding faculty.
