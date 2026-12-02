# DailyForm v28 — manual sync development preview

Use synthetic data only, in separate browser profiles. Local storage is still device-wide, not isolated by account. Export an external backup before updating. Do not clear browser storage on your primary device.

1. In dailyform-dev SQL Editor run supabase/002_sync.sql once (001 must already be installed). Do not publish the SQL folder or tests to GitHub Pages.
2. Deploy the updated application files. Close all app windows and reopen to activate the updated offline cache.
3. Sign into a verified test account in a fresh browser profile. Add synthetic records. Settings > Cloud sync > Check cloud, then Upload local records. Approve the upload.
4. Sign into the same test account in a second fresh profile. Check cloud, export a backup, then Restore cloud records. Confirm records appear after reload.
5. Change records on the second device and upload. Attempt upload from the first device: it should refuse the stale revision. Export backups before any restore. There is no automatic merge.
6. Use a different verified test account in a third fresh profile. Check cloud: no snapshot should appear. Verify directly with authenticated API calls that the second account cannot select, update or insert rows owned by the first account, and anonymous requests cannot read or write snapshots. Do not use the SQL editor's privileged role as evidence of RLS enforcement.
7. Test logout, recovery, offline edits, failed network requests, and backup restoration before using real data.

Manual full snapshots replace supported local categories on restore, including deletions. No automatic upload, no merge, no background sync. Apple Health, exercise drafts, auth tokens and diagnostic records are excluded. Snapshot size limited to 900 KB client-side. Local records are not encrypted or isolated by account; do not share a browser profile. Concurrent tabs can still interfere with local writes: close other DailyForm windows before syncing. Server-side policy execution and live two-account testing are pending. Existing dailyform_documents remains deny-all. The new table has authenticated owner-only read/insert/update policies; no delete grant. Account deletion cascades on the database side. This is not a production release.
