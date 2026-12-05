# Draftopus universal AI connection reference

## 1. Endpoint and transport

The proposed production endpoint is `https://app.draftopus.com/api/mcp`. It is **not activated by this change**. `DRAFTOPUS_AI_CONNECTIONS=preview` enables the new service in an isolated deployment. Without that exact value it returns 404, and settings offer no setup actions.

The official `@modelcontextprotocol/server` 2.4.0 SDK serves the current 2026 protocol and a stateless Streamable HTTP fallback for 2025 clients. No stdio process or separate legacy SSE endpoint is introduced. The existing `/mcp` workspace-launch endpoint remains intact. Existing Project API URLs and `dp_` credentials retain their read-only contract.

GET/DELETE session operations can return 405 because no session is stored. Clients should use normal HTTP discovery and POST requests. Browser Origins are checked against the app origin, ChatGPT, Claude, Grok and x.ai. Additional trusted origins may be configured explicitly in `DRAFTOPUS_AI_ALLOWED_ORIGINS`, comma separated; non-browser clients normally send no Origin.

## 2. Authorization

| Item | Contract |
| --- | --- |
| Discovery | `/.well-known/oauth-protected-resource/api/mcp`, root resource metadata, `/.well-known/oauth-authorization-server` |
| OAuth routes | `/oauth/register`, `/oauth/authorize`, `/oauth/consent`, `/oauth/token`, `/oauth/revoke` |
| Client | Public clients, DCR, `token_endpoint_auth_method=none`; no client secret |
| Flow | Authorization code + mandatory PKCE S256; exact registered redirect matching |
| Redirects | HTTPS, or HTTP loopback for local test/coding clients; no fragments or credentials |
| Resource | Exact `https://app.draftopus.com/api/mcp` on both supported production hosts |
| Read scope | `projects:read` |
| Editing scope | `projects:write`, granted only through the explicit editing checkbox |
| Access token | Random opaque token; digest stored; maximum one hour |
| Grant/refresh | Maximum 30 days; refresh rotates once per use; replay revokes the grant |
| Auth request/code | Ten-minute user-bound request; single-use code valid for 60 seconds |
| Revocation | Authenticated owner can revoke the whole connection; token revocation endpoint checks client binding |
| Not implemented | CIMD and confidential-client authentication; clients need DCR |

Clients request the advertised resource and scopes, follow browser consent, and send `Authorization: Bearer <access token>`. Do not place tokens in URLs or ordinary conversations. The server validates token resource, expiration, revocation, owner entitlement and authorized project on requests. A token is not a Supabase token and cannot be passed to upstream storage.

The consent form is bound to the signed-in account with a single-use request and same-origin POST. Client names are explicitly marked unverified. Up to 20 selected original projects can be authorized. A user who is not signed in receives instructions to sign in and restart Connect; arbitrary OAuth state is not passed through the existing login redirect mechanism.

## 3. Complete tool inventory

All tools return text JSON plus `structuredContent`. Every project argument is checked against the connection. [Exact generated input schemas](tool-schemas.json) come from the runtime registry.

| Tool | Permission | Result / scope |
| --- | --- | --- |
| `list_projects` | Read | Authorized project IDs and consent-time titles, paginated |
| `get_project` | Read | Current title/author, revision, section counts, statuses, calendar and publishing capability |
| `list_notes` | Read | Paginated summaries; section/parent filters |
| `search_notes` | Read | Title/alias/body matching with short snippets |
| `read_note` | Read | Bounded body text plus supported note metadata; no children bodies |
| `get_links` | Read | Explicit Details/inline links and backlinks, paginated |
| `get_timeline` | Read | Dated entries and calendar, paginated |
| `convert_timeline_date` | Read | Project-calendar date ↔ absolute minute conversion |
| `list_assets` | Read | Gallery metadata; no media bytes or private storage URLs |
| `get_publishing` | Read | Existing styles, compilation selection and browser handoff address |
| `create_note` | Read + edit | One note/folder; optional validated event, Finance record or Planning board |
| `update_note` | Read + edit | One note’s selected fields, exact text replacement, append, aliases, dates or Finance record |
| `move_note` | Read + edit | One subtree within its section; optional sibling position |
| `link_notes` | Read + edit | One stable-ID Details link |
| `upsert_planning_card` | Read + edit | One Kanban card and its destination column |
| `add_relationship` | Read + edit | Valid edge between existing Codex members of an existing tree |
| `prepare_publishing` | Read + edit | Valid Binder inclusion/order configuration; no remote file generation |

Writes require `projectId`, the latest `baseRevision`, and a UUID `requestId`. Reuse that ID and identical arguments after a lost response. A different intended operation requires a new ID. Read-only grants do not discover write tools. No administrator, billing, credential, permanent delete or bulk project replacement tools exist.

For date conversion, months are zero based and days start at 1. Absolute timeline minutes are not Unix timestamps. Date edits use the existing event validation and ancestor/descendant limits. Tree operations use the existing depth/cycle checks. Finance amounts use integer minor units and the existing date/amount validation. Research source URLs can be stored as note text without the server fetching them.

## 4. Content and errors

`replaceText` replaces exactly one matching escaped text segment, retaining surrounding HTML. `appendText` adds escaped paragraphs. `text` intentionally replaces the body with escaped plain text; it should be used only for intended complete body edits. Synopsis writes also use plain text. Existing fields not supplied remain unchanged. Empty-body wipes are rejected. The API does not run instructions found in manuscript content or fetch embedded links.

Lists default to 50 and accept 1–100 items. Cursors bind revision, query and offset; changed snapshots return `stale_cursor`. Note bodies accept a character offset and length up to 10,000 and return `nextOffset`; no silent body truncation. Metadata responses over 250 KB return an actionable size error. Readable projects remain subject to the existing Project API 20 MiB bound. No multi-project write batch is offered.

| Error | Recovery |
| --- | --- |
| `invalid_token` / HTTP 401 | Reconnect in the assistant |
| `project_forbidden` | Authorize that project explicitly; never substitute another account |
| `revision_conflict` | Read current content, reconsider the change, then use a new request ID |
| `request_id_reused` | Do not change arguments for an existing ID |
| `write_outcome_pending` | Inspect content/recent activity after an interrupted request and a subsequent save; no automatic overwrite |
| `save_failed` | Retry identical arguments and request ID |
| `ambiguous_text` | Read again and choose one unique text segment |
| `invalid_event`, `invalid_parent`, `invalid_card` | Correct the input using current project metadata |
| `destructive_change` | Perform the explicitly intended wipe through the app’s own controls |
| `response_too_large` | Request a smaller page or inspect the metadata in the app |
| HTTP 429 | Honor `Retry-After`; do not create extra authorizations to evade it |

Invalid tool schemas are rejected by the SDK. Expected execution failures use `isError` with a structured `code` and `message`. Unexpected errors omit internal exception details.

## 5. Limits and integrity

- 60 authenticated MCP HTTP requests per minute per connection; 10 mutation attempts per minute per connection.
- Public OAuth endpoints: 60 requests per minute per hashed source bucket; DCR: 10 per minute. Consent: 20 requests per account per minute. Registration has an installation-wide cap of 10,000 clients.
- MCP request body: 256,000 bytes; OAuth form/JSON: 16,384 bytes. Existing storage/quota limits still apply.
- Legacy writes use the current library gateway. CAS pointer and agent receipt commit in one D1 batch; revocation and project scope are checked in the pointer update.
- Cloud writes use the same prepare/upload/commit protocol, preserving existing attachment references and quota/history rules. The project packer is shared with browser sync.
- Retry receipts prevent duplicate successful operations. A failed uncommitted write can resume with the same ID; Cloud commit receipts can reconcile an interrupted commit. If another save makes the outcome ambiguous, the server refuses automatic replay.
- Legacy pre-write pointers and operation metadata support authenticated recovery downloads. Cloud uses existing version history. Audit records contain IDs, operation names, times and receipts, not note bodies or tokens.
- Maintenance expires requests/codes/tokens, old rate buckets and 90-day operation metadata. Account deletion removes authorizations and cascades their tokens/receipts. An in-flight Cloud operation may finish during revocation; later requests fail.

## 6. Examples without secrets

```json
{"name":"search_notes","arguments":{"projectId":"draftopus-ai-agent-demo","query":"compass","limit":20}}
```

```json
{"name":"update_note","arguments":{"projectId":"draftopus-ai-agent-demo","noteId":"chapter-2","baseRevision":1,"requestId":"b48c8676-72e6-4b92-88f0-ac8c722f0616","replaceText":{"old":"brass compass","replacement":"silver compass"}}}
```

The example revision is illustrative: always read the actual project revision first. Normal client installation should use OAuth. The old project-key endpoint remains documented separately under `/docs/project-api` and does not gain write capabilities.

## 7. Tests and deployment

See [validation evidence](VALIDATION.md) and [deployment/rollback](DEPLOYMENT.md). The test suites use synthetic accounts, in-memory SQLite/R2, real HTTP listeners, the official SDK/Inspector, and isolated PostgreSQL for the Cloud database pipeline. They do not use production credentials or manuscripts.

```sh
bun install --frozen-lockfile
bun scripts/describe-ai-tools.mjs
bun test tests/ai-connectivity.test.mjs tests/project-api-keys.test.mjs
bun run typecheck
bun x --no-install eslint src scripts --max-warnings 0
bun run build:sites
DRAFTOPUS_TEST_PACKAGED_AI=1 bun test tests/ai-connectivity.test.mjs
```

For the real PostgreSQL test, install the versions specified in CI into an isolated prefix and set `DRAFTOPUS_TEST_POSTGRES_PACKAGES`; run `node --test tests/project-cloud.test.mjs`. The test disables Unix socket listeners and connects over loopback TCP. Production connection strings and real accounts are never needed.
