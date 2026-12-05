# Draftopus project storage

Draftopus Cloud stores selected projects in a private Supabase Storage bucket. An authenticated Worker supplies the permanent Draftopus account ID and checks the Cloud entitlement for every request. The configured owner account has a permanent grant and uses the same 10 GB quota as paid accounts. Grants for the private schema and inventory RPCs are limited to the backend. A restrictive storage policy protects this bucket from unrelated public or signed-in policies.

## Runtime settings

| Protected Sites setting | Value or purpose |
| --- | --- |
| `SUPABASE_URL` | HTTPS origin of the approved Supabase project |
| `DRAFTOPUS_CLOUD_GATEWAY_KEY` | Revocable random Cloud-only token for the `draftopus-cloud` Edge Function |
| `DRAFTOPUS_CLOUD_STORAGE_ENABLED` | `1` enables the private storage service behind existing entitlement checks |
| `DRAFTOPUS_CLOUD_OWNER_ACCOUNT_ID` | Internal account ID for the permanent owner grant. The authenticated email must also match `KATCHAMAK_ADMIN_EMAIL`. Leave unset in environments without an owner grant. |
| `DRAFTOPUS_CLOUD_HISTORY_VERSIONS` | `10` total snapshots per project including the current one |
| `DRAFTOPUS_CLOUD_CAPACITY_BYTES` | Verified available project storage budget. Free is 1,000,000,000. Update only after checking organization billing, other projects and remaining capacity. |
| `DRAFTOPUS_CLOUD_EGRESS_BYTES` | Operator transfer warning budget. Free is 5,000,000,000. |
| `DRAFTOPUS_CLOUD_MAINTENANCE_TOKEN_SHA256` | Protected signing key derived inside Supabase from a separate secret in Vault |
| `DRAFTOPUS_CLOUD_WARNING_PERCENT` | Per-account near-capacity warning, default 85 |
| `DRAFTOPUS_CLOUD_WRITE_REQUESTS_PER_MINUTE` | Default 240, configurable between 20 and 1,200 |

Deploy `supabase/functions/draftopus-cloud` with platform JWT verification disabled and its own token verifier enabled. Store the lowercase SHA-256 digest of the high-entropy gateway token as the Edge Function secret `DRAFTOPUS_CLOUD_KEY_DIGEST`. The function permits only the four named Cloud RPCs and the private bucket's UUID object paths. Supabase supplies its backend credential to the function inside the project. The public browser receives neither credential. Coordinate rotation of the gateway token and digest during a maintenance window and verify a rejected anonymous invocation and a successful authenticated storage check.

### Account deletion gateway

Keep the Sites secret `DRAFTOPUS_ACCOUNT_DELETE_KEY` and the Supabase Edge Function secret `DRAFTOPUS_ACCOUNT_DELETE_KEY_DIGEST` paired. The Sites value uses `dad_` followed by 64 cryptographically random lowercase hex characters. The Edge Function stores the lowercase SHA-256 digest of the full value, including the prefix.

Redeploy the saved Sites version after applying the runtime configuration. On a new isolated registered test account, `Send verification code` should result in a 204 for the gateway’s `HEAD /account-deletion` check and open the administrator code field. A 401 at that step indicates that the gateway token or deletion verifier failed; verify both pairs before investigating mail delivery. Test permanent deletion in an isolated environment.

## Provider capacity and cost

On 28 November 2026 the organization **Morana: Bloodline Protocol** was on Free. Its one active project was **Draftopus Auth** in Frankfurt. **LegendKeeper Bridge** was inactive. The billing dashboard showed 0 of 1 GB Storage, 0.027 of 0.5 GB database, 0.004 of 5 GB uncached and 0 of 5 GB cached egress, 290 of 500,000 Edge invocations and one monthly active user before the synthetic verification runs. A shared 1 GB budget cannot accommodate a single 10 GB subscription.

Pro starts at USD 25 per month. Its included USD 10 compute credit covers one Micro compute instance. A second active Micro adds approximately USD 10/month at standard rates. Paused projects do not accumulate compute hours. Pro includes 100 GB shared Storage, then USD 0.0213 per extra GB-month, and 250 GB each of uncached and cached egress, then USD 0.09 and USD 0.03 per GB respectively, subject to billing configuration. The default Pro spend cap governs eligible overages. Check the dashboard for the actual amount and enabled services before upgrading. [Supabase pricing](https://supabase.com/pricing) · [Compute billing](https://supabase.com/docs/guides/platform/manage-your-usage/compute) · [Spend cap](https://supabase.com/docs/guides/platform/spend-cap)

Admin metrics cover physical storage in this project's buckets, current project usage, historical-only storage, pending uploads, garbage, database size and changes since the preceding daily reading. The app's rolling 30-day transfer count includes private object responses served through its gateway. Organization egress, other projects, retries, provider-level billing and cached transfers are visible in the Supabase billing dashboard. Keep the configured budget below any capacity allocated to other active projects.

The Worker stops offering new purchases when physical usage or observed transfers reach 85% of the configured budget, growth since the preceding daily sample exceeds or reaches 10% of capacity, or retained history reaches 25% of capacity. New sales also require at least 20,000,000,000 free bytes for another full account and history headroom. Existing subscribers share physical capacity without advance allocation. Review alerts, increasing capacity only after owner approval. Failed capacity reads close the purchase gate. The maintenance route's administrator warning has a 24-hour send limit.

## Sync, quota and recovery

Each account has 10,000,000,000 bytes across all its Cloud projects. Current manifests, project content, trash, inline media and attachments count toward quota. Identical chunks within an account count once. Older version content, pending uploads and garbage are tracked as operator overhead. Transfers use chunks of up to 4 MiB. One pending reservation per account serializes competing writes and quota checks. The same write ID resumes an interrupted upload. A stale revision is rejected so the device can preserve a separate local copy.

While the signed-in app is open, background sync checks for local changes at 30-second intervals. Every completed sync creates a recovery point after all referenced chunks and the project manifest have been verified. Each project's history retains up to ten total versions. Historical-only content has one additional account allowance of headroom. The oldest noncurrent versions may age out sooner when it fills. A full account can continue to download, restore or export. Removing a remote copy advances its deletion marker and preserves the local project.

New Cloud purchases record the policy version supplied at checkout. Canceling renewal preserves access through the paid end. After expiry, new Cloud writes stop and the customer has 30 guaranteed recovery days. A retained project remains available for read/export. A manual review for permanent removal requires the end of that period and at least seven days after a recorded warning reached the customer. Verify the accepted policy, delivered or acknowledged warning and the project's immutable creation time. A missing creation time or a creation time before acceptance excludes the project from this policy. Creation dates for historical projects stay unknown. The maintenance job only removes expired upload reservations and unreferenced objects. It never deletes live customer projects for nonpayment.

Recovery versions reside in the same Supabase project as the primary copies. The verified customer recovery service covers prior content, not loss of the provider project. Supabase database backups cover storage metadata only. A provider-loss recovery commitment requires independently stored object bytes and a coordinated metadata restore drill. [Supabase database backups](https://supabase.com/docs/guides/platform/backups)

## Maintenance and rollback

Apply the versioned SQL migrations in order. With `pg_cron`, `pg_net`, Vault and `pgcrypto` installed, generate 32 random bytes inside Postgres using `extensions.gen_random_bytes(32)`. Store their hex encoding as `draftopus_cloud_maintenance_token` in Vault. Store the canonical HTTPS maintenance URL separately as `draftopus_cloud_maintenance_endpoint`. Transfer only its token's SHA-256 hex digest to the protected Sites signing setting. This digest is itself a signing credential. Keep it out of logs.

The production cron named `draftopus-cloud-maintenance` runs `select draftopus_cloud.run_maintenance()` every 15 minutes. The HTTP queue holds only a time-bound HMAC of the method, route and UTC timestamp. Requests from stale or repeated timestamps are rejected. Inspect HTTP results by joining `draftopus_cloud.maintenance_requests.request_id` to `net._http_response.id`. An SQL job success records submission and the separate HTTP result proves Worker execution. Each run reclaims up to 100 unused objects and 20 expired reservations. A stalled reservation expires after 30 minutes and a late orphan becomes eligible after two hours. [Supabase scheduling](https://supabase.com/docs/guides/functions/schedule-functions) · [Supabase Vault](https://supabase.com/docs/guides/database/vault)

For rollback, close the sales switches, keep customers' data in place, restore the last verified Worker/function pair and check read/export with an isolated account. The cron can be temporarily paused via Supabase Dashboard if the maintenance handler is unavailable. Re-enable it after checking two HTTP successes, outstanding reservations and physical garbage. Never reset the database or bucket for an application release.

## Isolated verification

`node --test tests/project-cloud.test.mjs` runs Worker authorization checks. To include the PostgreSQL concurrency, duplicate-write, ownership, quota, history and cleanup tests, supply `DRAFTOPUS_TEST_POSTGRES_PACKAGES` pointing to a separate npm prefix with `embedded-postgres@17.12.0-beta.19` and `pg@8`. This local test uses actual SQL connections and a simulated Storage HTTP service.

For authorized hosted checks set `SUPABASE_URL` and run `node scripts/test-hosted-project-cloud.mjs`. Enter the Cloud-only token at the protected terminal prompt. It checks actual private Storage and Postgres with synthetic owner identities, a small manuscript, metadata, PNG cover, image attachment and text file. The script exercises a historical restore, quota rejection at a reduced test boundary, write denial after expiry and cleanup. To exercise the browser and offline queue, use `node scripts/test-hosted-cloud-browsers.mjs` under the same conditions. Its local synthetic login is isolated from production accounts.

The November 28 hosted run restored both complete revisions and both attachments, rejected another owner's access, rejected a stale or interrupted write and accepted a retry. Two projects that separately fit within a 2,250-byte synthetic quota could not jointly overrun it under concurrent writes. Two independent Chrome profiles then transferred project text, metadata, image and attachment, wrote offline to IndexedDB, reconnected, refreshed the second device, reloaded and exported the project as TAR. The restored attachment matched SHA-256 `e7b89b0c178f9507b3fe66daffc75b714749054d98048929c1641342cacefcc5`. These tests used the real backend and small isolated fixtures.
