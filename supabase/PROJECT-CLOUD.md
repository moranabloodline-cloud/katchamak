# Draftopus project storage

Apply `migrations/20261128184402_draftopus_project_cloud.sql` to the selected Supabase project using its normal migration history. The migration adds the `draftopus_cloud` schema, two service-only RPCs, a private `draftopus-project-cloud` bucket and a restrictive policy for that bucket. It has no dependency on an email address or a Supabase Auth user ID. The Worker supplies the authenticated Draftopus account ID.

## Service configuration

| Sites Worker setting | Purpose |
| --- | --- |
| `SUPABASE_URL` | HTTPS API URL of the selected environment |
| `DRAFTOPUS_CLOUD_SERVICE_KEY` | Protected server credential with service access to that Supabase project |
| `DRAFTOPUS_CLOUD_STORAGE_ENABLED` | Set to `1` after migration, private Storage verification and maintenance setup |
| `DRAFTOPUS_CLOUD_HISTORY_VERSIONS` | Explicitly selected count of revisions including the current revision, from 2 to 50 |
| `DRAFTOPUS_CLOUD_WARNING_PERCENT` | Warning threshold for current data, default 85 percent |
| `DRAFTOPUS_CLOUD_WRITE_REQUESTS_PER_MINUTE` | Per-account transfer pacing, default 240 and configurable from 20 to 1,200 |

Use a separate test configuration and test entitlement for rollout verification. Keep the service credential in protected runtime settings. With Cloud disabled, existing data can be retained while the previous Worker version is restored. Keep the schema and bucket through rollback so that pending or completed uploads can be reconciled after service resumes. Never reset the project to roll back billing or the application.

At the November 28, 2026 inspection, Draftopus Auth was healthy in Frankfurt with no public application tables, buckets or object policies. Its Supabase organization was on Free with 1 GB of file storage. Provision sufficient capacity before paid Cloud launch. The published Pro starting price is USD 25 per month and includes 100 GB of shared file storage with USD 0.0213 per additional GB per month. Its uncached egress allowance is 250 GB, followed by USD 0.09 per GB. Budget separately for database growth, version history, staging, and independent backups. Customer storage disclosure should use decimal GB. [Supabase pricing](https://supabase.com/pricing)

## What the allowance includes

The shared account allowance is 10,000,000,000 bytes. It counts the immutable chunks referenced by current opted-in project revisions, including the project manifest, serialized manuscript and metadata, items in the project's own trash, inline media in its existing encoded representation, and attached file bytes. An identical chunk across an account's projects counts once. Supabase object metadata and database indexes are infrastructure overhead. Historical-only chunks, incomplete uploads and garbage awaiting deletion are operator overhead. The customer usage meter shows the current data and the server tracks historical-only storage separately. Downloads generate provider egress costs. Image originals retain their stored bytes.

Uploads use chunks of up to 4 MiB. This is a transfer size, and longer files occupy multiple chunks. The server allows one concurrent upload reservation per account and applies the configured rate limit to successful reservation, upload, commit and delete operations. Retrying the same write ID resumes staged chunks. Applying another project revision requires the current revision number.

## Recovery and maintenance

Each successful project commit produces a recoverable revision as soon as its manifest and every referenced chunk have passed verification. Revision history retains up to the configured count per project. Historical-only bytes are bounded by one additional allowance per account. Older noncurrent revisions can be removed earlier to stay within that bound. The integration test uses three total revisions, with a small test quota. Set and publish approved production limits before selling Cloud.

Removing a Cloud copy explicitly removes that project's remote versions. The local project survives. A remote deletion marker advances the revision so an old queued edit cannot recreate the removed project accidentally. Historical recovery uses a separate local copy and verifies each downloaded chunk against its declared size and SHA-256 before rebuilding the project.

Schedule `maintainProjectCloud(env)` regularly and monitor failures, the count/age of `draftopus_cloud.garbage`, and expired rows in `draftopus_cloud.pending`. Each run handles up to 20 expired reservations and 100 object deletions. A reservation expires after 30 minutes of inactivity. Late storage writes missing an inventory row become eligible for physical cleanup after two hours. Size or object-count backlogs throttle additional uploads while reclamation catches up. Deletion of physical bytes uses the Storage HTTP API. The maintenance job operates solely on unreferenced objects and expired reservations.

An initial five-minute maintenance interval is suitable for staging. Verify two consecutive scheduled invocations and physical removal of an abandoned test upload. Keep a working maintenance trigger, confirm the quota and recovery flows in actual private Storage, and configure the production history and post-expiry terms before opening Cloud checkout.

After paid access ends, the Worker rejects new Cloud writes. A server-issued recovery permission allows the customer to read, export or explicitly delete their retained Cloud copy. Paid launch requires an approved and published recovery window, owner notification terms and a separately reviewed process for expired customer data. This migration includes no age-based deletion of customer projects.

Revision history uses the same Supabase project as the current data. To recover after loss of the entire project, provision an independently administered destination and verify coordinated backups and restoration of metadata **and** Storage bytes. Relevant provider documentation includes [Supabase database backups](https://supabase.com/docs/guides/platform/backups), [Storage access control](https://supabase.com/docs/guides/storage/security/access-control), [physical object deletion](https://supabase.com/docs/guides/storage/management/delete-objects) and [storage and egress pricing](https://supabase.com/pricing).

## Isolated verification

`node --test tests/project-cloud.test.mjs` runs fail-closed Worker checks. To include the SQL and Storage-adapter scenarios, set `DRAFTOPUS_TEST_POSTGRES_PACKAGES` to a temporary npm prefix containing `embedded-postgres@17.12.0-beta.19` and `pg@8`. The test starts a private loopback PostgreSQL cluster, applies the migration twice, exercises independent connections and uses an isolated Storage HTTP simulation with separate physical object bytes. The suite passed with an actual Draftopus manuscript, inline PNG cover and separate PNG attachment restored through the application's serializer, decoder and project import validation. It also tested concurrent reservations, exact-capacity replacement, denial of writes after expiry, history pruning, stale revisions and physical cleanup. The suite requires no provider key or customer data. No hosted staging Supabase project was identified in the connected organization. Run a separate hosted smoke test with actual private Storage before enabling paid purchases.
