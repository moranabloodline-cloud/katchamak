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
