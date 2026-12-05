# Draftopus AI connectivity — implementation report

**December 5, 2026 · Hosted synthetic staging deployed · Production integration remains disabled**

[Hosted staging results and testing URLs](STAGING.md) · [Instructions for Thomas](THOMAS_TEST.md)

## 1. Executive summary

Implemented a shared external-assistant connection with **17 MCP tools**, browser OAuth authorization, project-scoped read/edit access, revocation, revision protection, retry receipts and recovery. The existing workspace MCP and read-only Project API remain compatible. The new interface uses the existing settings location and components, with developer controls under Advanced Settings.

| Major capability | Status |
| --- | --- |
| HTTP protocol, tool discovery and scoped data operations | **IMPLEMENTED AND VERIFIED** — synthetic local HTTP and packaged Worker |
| OAuth PKCE, token rotation/revocation and account isolation | **IMPLEMENTED AND VERIFIED** — isolated tests |
| Shared Cloud write/attachment/CAS pipeline | **IMPLEMENTED AND VERIFIED** — isolated PostgreSQL; storage HTTP simulated |
| Desktop/mobile connection interface | **IMPLEMENTED AND VERIFIED** — synthetic browser fixture, 390 px mobile viewport |
| Grok Bot setup-message and authorization integration | **IMPLEMENTED — REAL CLIENT VERIFICATION REQUIRED** |
| ChatGPT/Claude provider-specific compatibility | **IMPLEMENTED — REAL CLIENT VERIFICATION REQUIRED** — no unsupported provider-specific setup buttons |
| Publishing automation | **PARTIALLY IMPLEMENTED** — inspect styles and prepare compilation selection |
| Remote PDF/EPUB/DOCX/HTML generation | **NOT SUPPORTED** — existing exports remain browser operations |
| Marketplace submission | **PARTIALLY IMPLEMENTED** — review package prepared; real app/publisher/asset checks outstanding |
| Approved marketplace installation link | **BLOCKED BY EXTERNAL PROVIDER** — no approved plugin ID exists |
| Grok chat connection | **NOT SUPPORTED** by this integration |

## 2. Official documentation researched

[Research and source URLs](RESEARCH.md) records the requested Grok Bot/marketplace pages, official Grok Bot MCP and deep-link documentation, current and legacy MCP specifications, official SDK/Inspector, Grok Build/Cursor distinctions, ChatGPT/Claude guidance, and Thomas’s three Author Media pages. Access date and unavailable/locked pages are stated. No undocumented installer URL or product equivalence was assumed.

## 3. Existing capabilities discovered

The old `/mcp` exposes a workspace-launch tool; it does not give an agent manuscript write access. The Project API is a distinct, read-only Binder/Codex interface with hashed, revocable project keys. Existing validated online-library CAS and Cloud prepare/upload/commit pipelines supply the data-integrity foundation. See [the baseline matrix](CAPABILITY_MATRIX.md).

## 4. Features implemented

- Universal SDK-based `/api/mcp`, with existing `/mcp` preserved.
- Public-client OAuth: discovery, DCR, explicit user/project consent, PKCE, short access tokens, rotating refresh and revocation.
- Targeted reads/search, structured note metadata, tree organization, links, chronology/date conversion, supported Kanban/relationship/Finance operations and publishing configuration.
- Connect Your AI cards, honest provider status, verified access activity, disconnect, audit/recovery controls and Advanced Settings.
- Deterministic synthetic demo, exact tool schemas, user/developer/owner documentation, submission worksheet and Author Update materials.

## 5. Files changed

The detailed [file inventory](FILES_CHANGED.md) groups every implementation, migration, interface, test and documentation file. The principal runtime files are `scripts/ai-authorization.mjs`, `scripts/ai-tools.mjs` and `scripts/ai-project-storage.mjs`. Existing services were extended rather than replaced.

## 6. Database changes

One additive D1 migration, `0021_ai_connections.sql`, creates seven authorization/receipt/rate-limit tables. It has been exercised against isolated SQLite. No production migration or Supabase schema change was applied. The project schema and store version remain unchanged. See [deployment requirements](DEPLOYMENT.md).

## 7. Security improvements

Project/owner isolation, explicit edit scope, hashed opaque tokens, resource validation, PKCE S256, single-use codes, refresh-replay revocation, consent CSRF protection, bounded requests/responses, rate limits, strict tool schemas, revision checks and auditability are implemented. Legacy CAS pointers and receipts commit atomically. Cloud reuses existing validated transactions and history. There are no administrator, payment, permanent delete or bulk-overwrite tools. Credentials do not appear in setup messages or submission materials.

## 8. User connection workflow

Open the project’s Connect Your AI settings, choose the Grok Bot preview setup, open/send the secret-free instruction, then authorize projects and optional editing in the browser. The app reports verified activity only after an authenticated request. A copied-message fallback is available. The draft-message step still requires the user to send it, and real Grok Bot behavior remains unverified. See [the user guide](USER_GUIDE.md).

## 9. Complete supported MCP inventory

Ten read tools and seven write tools are documented in [the developer inventory](DEVELOPERS.md#3-complete-tool-inventory), with [generated exact schemas](tool-schemas.json). Read-only grants discover only the read tools. Every write requires a current base revision and stable request ID.

## 10. Automated test results

The new connectivity suite passes **7/7 grouped tests**, including real HTTP SDK/Inspector, authentication failures, read/write scope, account/project boundaries, note workflows, calendar/planning/publishing configuration, 2,500-note pagination, invalid schemas, stale writes, lost-response retry, injected storage failure/recovery, request duplication, rate limits, legacy protocols and disabled-by-default behavior. The same suite is also run against the generated production Worker. [Validation evidence](VALIDATION.md) separates actual execution from pending real-client checks.

## 11. Regression test results

**57/57 workflow test files pass locally**, in addition to the separate real PostgreSQL suite and packaged checks. **18/18 selected regression files** also passed, covering storage/validation, Cloud/device sync, links/knowledge/tree movement, Kanban, Finance, chronology, publishing, rehydration, library, project files, requests and demo behavior. Project API tests and Administration/account-deletion tests also pass. Pre-existing full-snapshot, responsive-browser and snapshot-path fixture failures were reproduced on the baseline commit and corrected without changing production behavior. The local rendered-publication artifact job is blocked by a missing Chromium binary and a denied browser download; no local pass is claimed for that job. The hosted GitHub publication-artifact step at `9c971ff` did pass EPUBCheck and rendered PDF validation.

## 12. Build results

Application and full TypeScript checks, zero-warning lint of `src`/`scripts`, the required build, and the explicit Sites build pass. Packaged Worker protocol and validation checks are recorded separately. A build is not a production deployment.

## 13. Remaining limitations

No actual Grok Bot, ChatGPT, Claude, Cursor or Grok Build client session was used. DCR is required; CIMD/confidential clients are not implemented. Direct remote publication-file generation, binary asset transfer, map-geometry editing, visual-canvas editing and bulk/destructive operations are unavailable. Remote access requires an online saved project. The 390-pixel browser check is responsive-layout evidence, not a real Android/iOS hardware test. Public legal/support/logo URLs and publisher identity require submission checks.

## 14. Marketplace readiness

[Marketplace copy and reviewer procedures](MARKETPLACE.md) and an internal field worksheet are ready for review. The real-app declaration cannot honestly be checked yet. The existing square logo has been inspected; its background plate and public availability still need confirmation. No application, terms acceptance or public claim was submitted.

## 15. Required real Grok Bot verification

Use the short [owner checklist](OWNER_VERIFICATION.md) with the synthetic project to verify app opening, agent-assisted setup, consent, discovery, read-only boundaries, a saved edit and revocation. SDK/Inspector or Grok Build evidence does not substitute for that test.

## 16. Deployment readiness

A separate HTTPS synthetic staging environment is now deployed and tested; see [STAGING.md](STAGING.md). The implementation remains subject to real Grok Bot verification before a provider-specific production launch. The production flag remains off and no customer data was touched. Before production: apply the additive migration, verify in isolated HTTPS staging and Grok Bot, then use the normal release procedure with prior static assets. [Deployment instructions](DEPLOYMENT.md) describe that sequence.

## 17. Rollback

Disable the preview flag, revoke affected authorizations, restore the prior Worker/release through the existing process and retain the additive tables/receipts. Content edits require deliberate project-level recovery; a code rollback does not undo them automatically. [Rollback details](DEPLOYMENT.md#4-rollback) avoid replacing unrelated newer author work.

## 18. Exact owner next actions

1. Open the prepared isolated HTTPS staging environment and review its synthetic workspace.
2. When Grok Bot access is available, follow the synthetic-project verification checklist. No coding or API developer account is required.
3. Confirm publisher identity/work email, legal organization wording and the logo presentation; approve any marketplace submission and public release separately.

[Author Update materials](AUTHOR_UPDATE.md) include an English explanation, 60-second and three-minute demonstrations, commands, screenshot suggestions and a factual press-copy checklist. No one has been contacted.
