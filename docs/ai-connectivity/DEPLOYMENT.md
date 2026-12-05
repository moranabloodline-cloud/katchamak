# Deployment and rollback

## 1. Current release posture

**Isolated HTTPS staging is deployed; production remains disabled.** See [the hosted staging report](STAGING.md) for its exact URL, access model, verified results and teardown. Real Grok Bot, ChatGPT and Claude verification is pending. No marketplace submission, publisher agreement, production database write or customer-project change was performed.

The new endpoint is disabled unless `DRAFTOPUS_AI_CONNECTIONS=preview`. The endpoint is under `/api/mcp` because `/mcp` already serves the existing workspace integration. Both supported production hostnames map OAuth resource identity to `https://app.draftopus.com/api/mcp` without redirecting bearer requests or changing old keys.

## 2. Required database change

Apply **`drizzle/0021_ai_connections.sql`** to the selected staging D1 database before enabling the preview. It creates seven tables: `ai_clients`, `ai_requests`, `ai_connections`, `ai_codes`, `ai_tokens`, `ai_operations`, and `ai_rate_limits`, plus their indexes. It does not alter existing manuscript storage, Supabase tables, customer projects or existing API-key rows.

No Zustand project schema/version change is required because no persisted project fields were introduced. The shared packer retains the existing Cloud manifest format. The account-deletion cleanup now references the additive authorization tables, so apply the migration before running the new Worker’s deletion maintenance, even if the preview flag remains off.

The repository’s existing migration/deployment procedure must be used. This document does not invent a production database CLI, credentials or a parallel deployment system.

## 3. Controlled release sequence

1. Take the normal operational D1/R2 backup and retain the current Sites version/release archive.
2. Prepare an isolated staging deployment using the same Worker and separate D1/R2/Supabase test storage. Do not reuse production bindings or account credentials.
3. Apply migration 0021. Enable `DRAFTOPUS_AI_CONNECTIONS=preview` only there.
4. Verify the resource metadata, OAuth flow, real `/api/mcp` discovery, read/write permissions, revocation, conflicts, retry and recovery using the synthetic demo.
5. Follow the owner checklist in the real Grok Bot application. A provider-side setup failure must remain a release blocker for provider-specific claims.
6. Confirm public logo/support/privacy URLs and the publisher details; review the marketplace package without submitting it.
7. After owner release approval, reconcile the latest GitHub source into the existing Sites project. Use `bun run build:sites:release <current-live-release-archive>` so old immutable assets remain available, then the normal Sites save/deploy flow. Preserve the audience and legacy paths.
8. Apply the additive production migration before the new Worker. Keep the preview disabled until the real-client evidence and approved release settings justify enabling it.
9. Check `/api/app-version` against the release source commit/tree and smoke-test with an isolated demonstration account. Do not test writes on a customer manuscript.

The local `build:sites` is a successful build check, not a claim that a production release archive with prior assets has been published.

## 4. Rollback

1. Remove `DRAFTOPUS_AI_CONNECTIONS` or set it to any value other than `preview`; new MCP access is disabled.
2. Revoke active `ai_connections` through the owner controls or a scoped operational migration before a future re-enable. Preserve receipts needed for recovery.
3. Restore the preceding Sites Worker/release archive using the normal version rollback procedure. The previous `/mcp` and Project API remain compatible.
4. Leave the additive tables in place during rollback. Dropping them destroys authorization/audit data and is unnecessary. Only remove them later under a separately reviewed retention procedure.
5. If an author wants to undo an edit, review the downloaded pre-edit project or restore the appropriate existing Cloud version. Do not roll back an entire library over newer unrelated work.

Code rollback does not automatically undo legitimate content edits already saved by an authorized assistant.
