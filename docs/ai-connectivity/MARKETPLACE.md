# Draftopus — marketplace submission review package

**Status: PARTIALLY IMPLEMENTED.** Copy and reviewer procedures are prepared. The actual Grok Bot test, publisher identity confirmation, public-URL checks and owner approval must precede submission. Nothing has been submitted and no terms have been accepted.

## 1. Form-ready product copy

**Product name:** Draftopus

**Organization / proposed handle:** Draftopus / `draftopus` — legal organization wording and handle availability require owner confirmation.

**Website:** `https://draftopus.com`

**Proposed MCP server URL:** `https://app.draftopus.com/api/mcp` — dormant until the approved deployment enables it.

**Short description**

Connect your writing, worldbuilding, research, planning, and publishing workspace with your AI assistants. Let them perform authorized tasks while you retain creative control.

**Extended description**

Draftopus gives authors a modular workspace for manuscripts, Codex entries, research, planning, chronology, assets, and publishing preparation. This connection lets your assistant search and read the projects you choose. If you allow editing, it can create and update notes, organize folders, connect information, manage supported planning cards and events, and prepare a manuscript compilation selection. You control which projects it can access and can revoke that access in Draftopus.

Draftopus does not require a built-in AI subscription or sell proprietary AI credits. Your assistant’s own access terms and usage limits apply. Remote access requires an online saved project. Publication files export through Draftopus’s existing browser workflow; this connector does not remotely generate PDF, EPUB, DOCX, or HTML files.

## 2. Publisher and assets

| Field | Prepared value / remaining check |
| --- | --- |
| First name | Nikola; owner confirms the submission identity |
| Last name / work email | Owner supplies the intended legal/publisher details; not inferred from private account information |
| Organization | Draftopus; confirm legal wording |
| Organization handle | Proposed `draftopus`; availability not tested |
| Logo asset | Existing `public/draftopus-logo.png`, inspected, 256 × 256 PNG |
| Proposed logo URL | `https://app.draftopus.com/draftopus-logo.png`; public retrieval must be verified |
| Logo presentation | Current asset has transparency. Confirm an accepted background plate before submitting; do not substitute a regenerated brand mark. |
| Support | Existing `https://app.draftopus.com/support` route; public reachability must be checked |
| Privacy | Existing linked `https://draftopus.com/privacy.html`; owner/legal review and public reachability required |
| Listing targets | Grok Bot after real-client verification; Cursor only after a separate client check; do not claim Grok chat support |

The current official form accepts a remote MCP URL or public repository. No extra mandatory manifest was established for this remote-server submission. [submission.json](submission.json) is an internal field worksheet, **not** a claimed provider manifest.

## 3. Authentication and permission explanation

The reviewer adds the HTTPS connection and completes Draftopus browser authorization. Draftopus supports a public OAuth client with automatic registration, PKCE S256, scoped project selection, one-hour access tokens and rotating refresh credentials. No reviewer should receive the owner’s password, an administrator key, a Supabase service credential or a permanent key in chat.

Read permission covers supported notes and metadata in selected projects. Optional editing permission exposes individual validated writes; no administrator tools or permanent delete operations exist. A connection can be revoked from **Manage access**. Writes reject stale revisions, preserve existing attachments and record operation receipts. Assistants may retain content they legitimately received according to their own provider’s policies; revocation does not erase that external history.

## 4. Reviewer procedure

1. Use a designated test account with appropriate app and online storage access. No account was created or purchase made by this implementation task.
2. Import [the synthetic demo](demo-project.json) and save/sync it through the existing app workflow.
3. Add the proposed MCP endpoint and authorize **only** the demo project. First choose read-only access; confirm no write tools are exposed.
4. Ask the assistant to list projects, read the three chapters, identify compass/sibling/lighthouse/date inconsistencies and cite note IDs.
5. Reconnect with editing allowed. Create the June Vale Codex entry, link it from Chapter 2 and organize the research note.
6. Update one exact phrase, create a publishing preparation card, and prepare a three-chapter compilation selection.
7. Confirm the results in the app, inspect recent changes and download the prior project or review Cloud history.
8. Revoke the authorization and verify subsequent calls fail.

The [developer reference](DEVELOPERS.md) and [exact schemas](tool-schemas.json) describe all 17 tools and their permissions.

## 5. Statements that must remain unchecked

- The marketplace form’s “tested locally and in the app” declaration until a real Grok Bot run is complete.
- Any claim that the integration is listed, approved, officially partnered, generally available or truly one-click.
- Any public announcement before the owner approves release and the real-client checklist passes.

The draft package is ready to review immediately; it is not yet eligible for an honest final submission declaration.
