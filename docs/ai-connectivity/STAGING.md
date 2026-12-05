# Isolated HTTPS staging — December 5, 2026

## 1. Testing addresses

| Purpose | Exact URL |
| --- | --- |
| Author testing guide | https://draftopus-ai-integration-staging.morana-bloodline.chatgpt.site/ |
| Open personal synthetic workspace | https://draftopus-ai-integration-staging.morana-bloodline.chatgpt.site/_stage/start |
| Open Connect Your AI | https://draftopus-ai-integration-staging.morana-bloodline.chatgpt.site/_stage/connect |
| Remote MCP resource | https://draftopus-ai-integration-staging.morana-bloodline.chatgpt.site/api/mcp |
| Protected-resource metadata | https://draftopus-ai-integration-staging.morana-bloodline.chatgpt.site/.well-known/oauth-protected-resource/api/mcp |
| Authorization-server metadata | https://draftopus-ai-integration-staging.morana-bloodline.chatgpt.site/.well-known/oauth-authorization-server |
| Official SDK hosted verifier | https://draftopus-ai-integration-staging.morana-bloodline.chatgpt.site/_stage/check |
| Mobile viewport verification | https://draftopus-ai-integration-staging.morana-bloodline.chatgpt.site/_stage/mobile |
| Environment/build identity | https://draftopus-ai-integration-staging.morana-bloodline.chatgpt.site/_stage/health |

[Concise instructions for Thomas](THOMAS_TEST.md) are ready to copy. Nothing was sent to him.

## 2. Access and isolation

- Dedicated Site ID: `appgprj_6b145d9ec56c819185af06b372cbee69`, with its own provisioned D1 `DB` and R2 `BUCKET`. All schema migrations, including 0021, were applied only to this new Site.
- The published test landing page and protocol metadata are public. Project data requires a verified Sites/ChatGPT identity or a scoped OAuth token. An actual platform sign-in was completed in the test browser.
- Each signed-in visitor receives a separate account-scoped copy of **Draftopus — AI Agent Integration Demo**, using the existing validated online-library services and revision system. No shared editable manuscript or production account database is used.
- Temporary, no-charge staging access is provisioned in the staging database only. Thomas’s existing Lifetime license is neither changed nor repurchased. No production license lookup, invitation email, or customer-project copy is needed.
- This temporary site uses ChatGPT sign-in, which is separate from the production Draftopus sign-in. No paid ChatGPT plan or API developer account is required by the staging code.
- Runtime bindings are allowlisted to `DB`, `BUCKET`, and the MCP preview flag. Supabase service/auth credentials, Paddle credentials, production admin settings and maintenance secrets are not forwarded, even if accidentally configured.
- The build refuses the production domains and any origin other than the exact staging origin. Billing, administration, project Cloud, legacy project-key management, uploads and sharing are unavailable here. Browser saves accept only the synthetic project, with a 1 MiB bound; imports and project deletion are rejected.
- Access closes at `2026-12-19T23:59:59Z` (December 20, 00:59:59 Europe/Belgrade). This does not delete project history or change production licensing.

The hosted path uses the existing D1/R2 library implementation. A separate hosted Supabase project was not purchased or created; its Cloud pipeline remains covered by the earlier isolated PostgreSQL suite, not by a claimed hosted Supabase test.

## 3. Hosted verification evidence

| Check | Observed result |
| --- | --- |
| Public HTTPS guide, health and both metadata documents | 200; all resource/issuer/authorization/token/registration/revocation URLs stay on staging |
| Anonymous project access | 401 |
| Forged identity headers sent from an external HTTP client | 401; platform identity cannot be supplied by that caller |
| Browser sign-in | Completed through the platform’s real sign-in flow |
| OAuth authorization code, PKCE, state and issuer | Passed through the real hosted consent and callback |
| Official MCP SDK connection | Discovered all 17 tools on hosted HTTPS |
| Authorized project listing and manuscript reading | Passed; only the tester’s synthetic project was visible |
| Note creation, update and subsequent read | Passed against live staging D1/R2 |
| Recovery | Authenticated download validated the pre-edit project, without the newly created note |
| Revocation | Previously usable access token rejected with HTTP 401 |
| Desktop settings and staging setup message | Reviewed in the real app; message contains only the staging endpoint |
| Mobile settings | Hosted 390 × 844 iframe; document width and scroll width both 390; setup panel focused and fully visible at y=117–830; copy action confirmed |
| Actual Grok Bot | **REAL CLIENT VERIFICATION REQUIRED** |

Recovery evidence is a validated pre-edit download, not an automatic rollback over later author edits. The mobile viewport is not a physical Android/iPhone hardware test. No actual Grok Bot, Claude or ChatGPT MCP client session is claimed; the ChatGPT account here supplies identity only.

## 4. Findings fixed during hosted review

1. **Browser consent origin.** `Referrer-Policy: no-referrer` turns a navigation POST’s Origin into `null`, which the existing strict consent check correctly rejected. Authorization pages now use `same-origin`; the staging wrapper preserves that response policy. Redirects carrying authorization codes keep `no-referrer`. Opaque/cross-origin submissions are still rejected and do not consume the request. See the [Fetch Standard](https://fetch.spec.whatwg.org/#append-a-request-origin-header), accessed December 5, 2026.
2. **Native D1 batch objects.** Cloudflare’s prepared statements have a `statement` string containing SQL. The batch helper previously confused that native field with its own measured wrapper and lost the bound statement. It now unwraps only a wrapper containing a statement object with a run method. The exact failure was reproduced with a Cloudflare-shaped fixture before the fix; MCP, administration, deletion and tracing regressions then passed.
3. **Useful browser handoffs.** The publishing handoff now uses the real workspace hash route and the current resource origin. Connect Your AI can be opened directly after the requested project loads. Staging Advanced Settings cannot offer a production project-key connection during loading.
4. **Mobile setup focus.** Selecting a provider moves focus and scroll to its setup region, instead of leaving the instructions below the visible mobile screen.
5. **Artifact integrity.** Staging packaging uses a replacement callback so JavaScript dollar sequences are not expanded into the bundle. The generated Worker is checked with the Node parser, with a timeout, before publication. The same normal frontend build and application services are retained.

## 5. CI and regression review

Commit `b486acb` was queued behind the previous oversized-log run; it had no final passing hosted CI result at the initial review. The corrected storage fixture already eliminated that log. The read-only verification workflow now cancels superseded runs and bounds its packaged-validation step to five minutes.

A temporary, narrowly scoped maintenance workflow cancelled only the three known superseded runs. It completed successfully and is removed from the final source. Its Actions write permission is not left on the normal verification job.

Replacement [workflow 551](https://github.com/moranabloodline-cloud/katchamak/actions/runs/47558044126) completed successfully, including PostgreSQL, generated publications, lint, TypeScript, build and packaged Cloud validation. The updated hosted fixes passed **15/15 focused tests** plus the request-trace regression. The normal workflow now also includes the three staging tests. The final commit’s full CI result is supplied with the handoff.

## 6. Deployment and recovery

The staging manifest is `{"project_id":"appgprj_6b145d9ec56c819185af06b372cbee69","d1":"DB","r2":"BUCKET"}`. It intentionally does not register a second Sites workspace plugin; external clients use `/api/mcp` and its own OAuth. The production manifest remains unchanged.

The final hosted check used native staging version **4**, source commit `4136e232869c00ec4a50b0ab693c0392b24a8a60` in its separate Sites repository, and deployment `appgdep_6b146a6ab8f08191ad1e7407b3f9ee7c`. A fresh authorization on that release passed discovery, reads, writes, recovery and HTTP 401 after revocation. The canonical GitHub source includes the same runtime changes plus this handoff documentation.

In the dedicated staging checkout, commit the source before building, run `bun run build` and `bun scripts/build-ai-staging.mjs`, package/push with the normal Sites source helper, save that exact source/archive pair and deploy only the staging Site ID. Do not copy production environment settings. Check health/build identity and the hosted verifier after publication. Staging-specific code is not activated by the normal production build.

To stop testing, unpublish only the staging Site or deploy it with its staging flag disabled. The built-in expiry also closes access. Keep its additive tables, operation receipts and project history if investigation/recovery is needed. Do not reset any database or restore a production snapshot. Native staging version 3 is the verified backend recovery point if a later interface-only release needs to be reverted.

Production remains version **655** on `https://app.draftopus.com`; its `DRAFTOPUS_AI_CONNECTIONS` flag was verified absent. A POST to its `/api/mcp` returned the existing HTML sign-up page, not a working MCP discovery response. No production deployment, environment update, schema migration, license change, manuscript write, marketplace submission or message to Thomas was performed.

## 7. Remaining external checks

Thomas should test the actual Grok Bot connection using the short instructions. In particular, verify that the bot can add a custom connection from the draft instruction, complete browser authorization, discover tools, save an instructed change, and respect revocation. The official SDK proof does not certify that provider workflow. Do not claim real Grok Bot compatibility, one-click installation, marketplace approval, physical-device testing, or remote publishing-file generation.
