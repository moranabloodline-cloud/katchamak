# Architecture audit and capability matrix

Baseline: `cabd52bd2a25b662a6fc28d9e1a9a2bd1b0d5b4f`, December 5, 2026. Review included the project’s AGENTS, README, context/status/direction/architecture files; Worker packaging; Project API and settings; D1 account/key storage; Supabase Cloud gateway/migrations; browser sync/Local Recovery; publishing; and release procedures.

| Capability at baseline | Audit classification | Result of this change |
| --- | --- | --- |
| `/mcp` opens the workspace using `open_novel_studio` | Implemented and working; not a manuscript automation service | Preserved and regression tested |
| Project API reads Binder/Codex with `dp_` keys | Implemented and working | Preserved on canonical and legacy hosts; no permission upgrade |
| Agent write tools, scoped OAuth, project selection | Missing | Added behind a disabled-by-default preview flag |
| Project key creation/revocation | Implemented and working | Existing management retained under Advanced Settings |
| Online legacy library CAS and note patches | Implemented and working | Shared gateway reused; optional atomic agent receipt added |
| Cloud prepare/upload/commit, quota and version history | Implemented and working | Shared pipeline reused and checked against isolated PostgreSQL |
| Browser autosave and Local Recovery | Implemented and working | Kept intact; stale writes rejected through existing CAS |
| Binder/Codex/Research/Templates/Prompts native edits | Implemented; not exposed as external tools | Scoped note read/create/update/move/link tools added |
| Planning/Kanban native behavior | Implemented; not exposed as external tools | Individual card create/update/move using app validators |
| Timeline calendar and hierarchy rules | Implemented; not exposed as external tools | Read, date conversion and validated date edits exposed |
| Relationships graphs and validation | Implemented; not exposed as external tools | Read existing tree data and add valid existing-member edges |
| Maps editing | Implemented in browser; agent compatibility untested | Notes and structured map metadata readable; geometry editing not exposed |
| Gallery/Project files | Implemented secure browser mechanisms | Asset metadata exposed; binary transfers not added to MCP |
| Finance validation/calculations | Implemented in app | Validated project bookkeeping records via notes; no banking/payment tools |
| Publishing selection/styles | Implemented in app | Read and compilation-selection tools added |
| PDF/EPUB/DOCX/HTML exports | Implemented browser pipeline; unsuitable for direct execution in the current Worker | Remain browser operations; no second export engine |
| Provider installation/status UI | Missing for universal connectivity | Explicit preview/support labels and server-verified activity |
| Grok Bot actual-client compatibility | Missing / untested | Still requires the real product |
| Marketplace listing/install ID | Missing | Review package prepared; no listing or invented install URL |

## Reuse and boundaries

The universal Note model remains authoritative. No new project fields or Zustand migration are introduced; store schema remains unchanged. The new D1 tables hold connection authorization and operation receipts, not a second manuscript database. Browser and server share packing, tree, chronology, Kanban, finance and relationship validation helpers. Existing API consumers remain read-only.

The source is GitHub-backed. The Sites source-opening helper failed before creating an editable checkout; development continued from the current GitHub source, which project documentation identifies as the source of truth. No Sites deployment, production schema change, customer project edit or external marketplace submission was made.
