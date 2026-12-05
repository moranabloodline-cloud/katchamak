# Validation evidence — December 5, 2026

Environment: isolated managed Linux workspace; Node 24.22.3; Bun 1.4.4. Synthetic accounts/projects only. No paid account, production credential or customer manuscript was used.

| Executed check | Result | Evidence boundary |
| --- | --- | --- |
| `bun test tests/ai-connectivity.test.mjs` | 7/7 pass | Real local HTTP server, real OAuth handlers, official MCP SDK 2.4.0 |
| Official MCP Inspector 2.18.0 | Pass | CLI tools discovery with strict schema checks and a real note read; invoked by the suite |
| Packaged Worker connectivity suite | Pass | Same endpoint suite against generated `dist/server/index.js`; not a hosted Cloudflare/Grok Bot session |
| Existing Project API tests | 2/2 pass | Both production host contracts, existing keys and Cloud reads |
| Administration and account deletion | 3/3 pass | Existing isolated tests with new migration and cleanup |
| Real PostgreSQL Cloud suite | 3/3 pass | Actual migration/transactions/ownership/quota/history; storage HTTP simulated; agent write and attachment preservation added |
| Selected existing regression files | 18/18 pass | Listed below |
| Complete workflow test-file sweep | 57/57 pass | Every Bun test file in the Linux CI workflow, excluding the separately listed PostgreSQL and publication-artifact jobs |
| Hosted publication-artifact job | Pass | GitHub workflow 548 at `9c971ff`: actual EPUBCheck and rendered print PDF checks |
| Local publication-artifact job | Blocked by environment | System Chromium binary is missing; official Playwright browser download was denied. Existing Publish regression passes; no local rendered PDF/EPUB validation claim |
| Application TypeScript | Pass | `tsc --noEmit -p tsconfig.app.json` |
| Full TypeScript | Pass | `tsc --noEmit` |
| Application/scripts lint | Pass, zero warnings | `eslint src scripts --max-warnings 0` |
| Required app build | Pass | `bun run build` in the selected environment |
| Explicit Sites build | Pass | `bun run build:sites`, Worker and 149 assets packaged |
| Packaged Cloud validation | Pass | Existing compatibility/validation suite against generated Worker |
| Desktop browser UI | Pass | Synthetic React fixture: setup guidance, access state, revoke confirmation/result, Advanced Settings |
| Mobile viewport | Pass | 390 × 844 CSS-pixel iframe viewport, width measured at 390 with no overflow |
| Actual Grok Bot / ChatGPT / Claude | Not run | External app verification required |
| Actual Cursor / Grok Build | Not run | Documentation evaluated only |
| Real device / production deployment | Not run | No claim of hardware or production rollout verification |

## Mandatory scenarios covered

Successful authenticated connection; discovery; invalid/expired/revoked credentials; PKCE failure and code replay; resource mismatch; refresh rotation/replay; scope separation; cross-account/project rejection; project listing; note search/reading/creation/update; folder creation and movement; Codex creation; internal links/backlinks; Timeline/date conversion; Kanban creation/update/move; relationships; publishing selection; asset metadata; 2,500-note pagination; invalid schemas; stale browser/agent revisions; lost response and injected storage interruption; retry/deduplication; wipe/permanent-delete rejection; recovery copies and preserved text; responsive interface; old API and 2025 MCP compatibility.

The interrupted-request checks simulate storage/network failure and discard a completed HTTP response before retry. They do not claim exhaustive packet-loss or Cloudflare edge-failure testing. Shared CAS is checked from both agent and browser directions; a full physical browser typing session concurrent with a real external assistant remains part of staging QA.

## Existing regression files executed

`cloud-library`, `cloud-validation`, `device-project-cloud`, `project-cloud-status`, `knowledge`, `note-links`, `tree-multimove`, `kanban`, `finance`, `story-calendar`, `timeline-hierarchy`, `publish`, `rehydration`, `library`, `workspace-sync`, `project-files`, `request-json`, and `read-only-demo` (all under `tests/`, `.test.mjs`).

The pre-existing `cloud-validation` fixture expected full project bodies from overview loading and failed on baseline commit `cabd52b` too. Its simulated account now explicitly selects the supported full-snapshot compatibility path, keeping the actual format/save/reload assertions. Deferred project behavior remains covered by the existing Cloud library tests.

The first local PostgreSQL attempt could not start its Unix socket in this environment. Its test now uses loopback TCP only; the real database suite subsequently passed. An initial older Bun lacked `node:test` mocking; validation was completed with the repository’s specified Bun 1.4.4.

The browser preview was checked through the supported preview relay after a direct loopback preview was unreachable. These are synthetic interface checks, not screenshots of a completed Grok Bot installation.

## Complete workflow sweep and baseline fixture corrections

The 57 test files in the Linux workflow were executed as separate Bun processes. All pass after fixture corrections. This is local workflow-equivalent test execution, not a claim that a hosted GitHub Actions run had completed at the time of this report. The PostgreSQL suite and packaged Worker checks were executed separately as listed above.

The first hosted run at `e8fde28` exposed a pre-existing Timeline fixture failure. The same failure was reproduced on baseline `cabd52b`: responsive hooks now subscribe to `MediaQueryList` events, but the old JSDOM stub only had `matches`. A shared complete media-query fixture now supplies those methods in the affected tests; the Prompt test explicitly models a wide screen. Page Format also receives the missing fixture. These changes do not alter production layout behavior.

The request-performance test also failed on the baseline because its R2 snapshot key did not follow the already-enforced account prefix and JSON filename rule. The fixture now uses the correct hashed owner prefix; its query-count, latency, storage-read and account-isolation assertions remain unchanged.

Workflow test files executed: `note-links`, `workspace-tabs`, `rehydration`, `gallery-migration`, `kanban`, `planning-story-boards`, `planning-canvas`, `library`, `release-store`, `story-calendar`, `timeline-panel`, `timeline-inspector`, `timeline-readonly`, `timeline-hierarchy`, `timeline-import`, `time-system`, `note-workflow`, `note-link-dialog`, `project-settings`, `editor-history`, `editor-divider`, `editor-headings`, `rich-editor`, `editor-tables`, `knowledge`, `page-format`, `paste-content`, `note-tree-keyboard`, `note-tree-add`, `prompt-composer`, `binder-split-count`, `note-status-sync`, `cloud-library`, `cloud-validation`, `local-recovery`, `request-json`, `request-performance`, `request-trace`, `account-auth`, `independent-access`, `administration`, `account-deletion`, `paddle-billing`, `paddle-commerce`, `project-cloud-status`, `device-project-cloud`, `project-api-keys`, `ai-connectivity`, `account-preferences`, `desktop-releases`, `application-updates`, `workspace-sync`, `desktop-sync`, `project-files`, `folder-access`, `web-library`, `publish`.

The packaged validation fixture now implements the storage list operation used by the existing project-copy poller. Previously its missing method produced a synthetic 503 and an enormous data-URL bundle stack in CI despite passing assertions. With the complete storage fixture, all 49 rejection cases and six import/save/reload checks pass with a concise success log. No production storage behavior was changed.

## Hosted staging follow-up

The December 5 follow-up completed a real platform sign-in, hosted OAuth/PKCE, official SDK discovery of 17 tools, manuscript reading, note creation/update/readback, authenticated pre-edit recovery download and revocation returning HTTP 401. The Cloudflare-specific form-origin and D1 statement-shape failures found during that review were fixed and reproduced in focused regressions. Full details, scope, current staging URL, mobile evidence and remaining Grok Bot checks are in [STAGING.md](STAGING.md).
