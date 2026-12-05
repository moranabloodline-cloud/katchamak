# Draftopus AI connectivity — verified research

**Access date: December 5, 2026.** Sources are official product/protocol documentation except the Author Media pages, which are primary sources for Thomas’s workflow. Documentation establishes advertised capabilities; it does not establish that Draftopus has been tested in those applications.

## 1. Grok Bot

| Question | Verified finding | Source |
| --- | --- | --- |
| Remote transport | Streamable HTTP; legacy HTTP+SSE fallback; command-based stdio on the bot computer | [MCP support](https://docs.grok.com/grok-bot/mcp) |
| Authentication | OAuth with PKCE and refresh; preregistered clients, DCR and CIMD; static bearer/custom headers | [MCP support](https://docs.grok.com/grok-bot/mcp) |
| Agent installs a connector | The bot can add a custom MCP server by URL. The user completes provider authorization. No documented public HTTP installation API was established. | [Connect an app](https://docs.grok.com/grok-bot/computer-and-apps#connect-an-app) |
| Manual setup | Connect apps → Add a custom connector → Remote HTTPS; URL, optional headers and OAuth client fields | Same source |
| Credential handling | Connector authorization is separate from installation; OAuth credentials remain on the provider’s connector backend | Same source |
| Permissions | Account access and team policy apply; installation alone does not prove authentication | Same source |

The implemented server uses OAuth instead of asking authors to obtain an API developer account or paste a permanent token into a chat. This is a design decision based on the supported connection methods, not a claim of completed Grok Bot certification.

## 2. Installation and deep links

[Official Grok Bot deep links](https://docs.grok.com/grok-bot/deep-links) document:

- `grokbot://app/v1/prompt?id=<bot-id>&text=<message>` opens an **unsent** draft of up to 1,000 characters. Omitting the bot ID selects the user’s primary bot; without a primary bot, it does nothing.
- `https://x.ai/bot/plugin/<plugin-id>` opens an existing marketplace plugin for installation and authorization.
- A custom connector has no shareable installation link.

Draftopus therefore implements a secret-free setup-message link and copy fallback. It does **not** label that workflow “one click.” It does not invent a Draftopus plugin ID, web prompt URL, connector-install parameter or direct installation API. Whether a bot successfully follows the prefilled message must be tested in Grok Bot.

## 3. Marketplace

The [requested marketplace](https://x.ai/bot/marketplace) redirected to [Grok Marketplace](https://grok.com/marketplace). The [submission page](https://x.ai/bot/marketplace/submit-a-plugin) redirected to [Submit a plugin](https://grok.com/marketplace/submit-a-plugin).

The form requests publisher name, work email, organization and handle, an MCP URL **or** public repository, a square logo URL, optional website, description, desired product listings and testing instructions. It requires a declaration of local **and app** testing and acceptance of linked publisher terms. Every submission is reviewed. Grok chat is labeled “Coming soon”; Grok Bot and Cursor are separate listing targets.

A remote MCP URL is accepted by the current form; no additional mandatory Grok Bot manifest was established. No submission or legal acceptance was performed. See [the review package](MARKETPLACE.md).

## 4. Products must remain distinct

| Product | Documentation supports | Draftopus verification |
| --- | --- | --- |
| Grok Bot | Persistent cloud assistant and custom connectors | Protocol implementation tested; actual app pending |
| Grok chat | Consumer chat product; marketplace listing still marked coming soon | No connection action advertised |
| Grok Build | Coding agent; Agents Window and Terminal UI | Evaluated from documentation only |
| Cursor | Editor/agent product with its own connector configuration and install routes | No real Cursor test performed |

[Grok Bot overview](https://docs.grok.com/grok-bot/overview), [Grok Build overview](https://docs.grok.com/build), [Build MCP](https://docs.grok.com/build/agents-window/mcp), and [Build install links](https://docs.grok.com/build/agents-window/mcp/install-links) distinguish the surfaces. The documented `cursor://anysphere.cursor-deeplink/mcp/install` mechanism belongs to the coding surface; it is **not** used as a Grok Bot installer.

[Build pricing](https://docs.grok.com/build/agents-window/models-and-pricing) lists a limited Free plan. Build documents remote MCP and OAuth support. It could supply additional coding-client evidence if an existing account is available, but it would not replace a Grok Bot test. No account, subscription or paid usage was purchased or created.

## 5. Thomas’s workflow

The public [Grok Bot Connection](https://www.authormedia.com/patron-toolbox/grok-bot/) and [AI Agent Connection](https://www.authormedia.com/patron-toolbox/agents/) pages describe assistant-specific revocable tokens, tool access and agent-assisted setup. Detailed instructions and the connection token are behind a Patreon lock; those private instructions were not accessed.

[Thomas’s Grok Bot tutorial](https://www.authormedia.com/get-more-time-to-write-by-using-a-grok-bot/) demonstrates a user-assisted initial sign-in followed by the agent configuring a WordPress application password and using its REST API. It emphasizes task execution and continued cloud work. It does not establish a public Grok Bot one-click installation API for Draftopus.

**Product inference:** a useful demonstration should show the assistant doing an author’s task and saving an authorized result, rather than merely opening a chat or displaying an endpoint.

## 6. Protocol and other clients

Reviewed sources:

- [MCP introduction](https://modelcontextprotocol.io/) and [documentation index](https://modelcontextprotocol.io/llms.txt).
- [Current authorization specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) and [current transports](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports).
- [2025 authorization](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization) and [2025 Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), for compatibility.
- [Official TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk): v2 is the current line; the installed server/client packages are pinned to 2.4.0.
- [Official MCP Inspector](https://github.com/modelcontextprotocol/inspector): pinned to 2.18.0 for executed CLI tests.
- [ChatGPT connected apps](https://help.openai.com/en/articles/11487775-connected-apps-in-chatgpt): availability depends on plan, interface, region and workspace controls.
- [Claude custom connectors](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp): remote connectors and OAuth/DCR workflows are documented; actual Draftopus compatibility is pending.

The implementation uses the official SDK’s current HTTP handler with stateless support for 2025 clients. OAuth advertises RFC 9728 resource metadata, RFC 8414 server metadata, PKCE S256 and resource-bound opaque tokens. DCR is supported; CIMD is not implemented, so clients must support DCR. No confidential-client secret or token pass-through shortcut is introduced.

## 7. Access limitations

`https://x.ai/bot` and `https://grok.com/bot` could not be retrieved by the research tool; the accessible official docs supplied the product evidence. Draftopus public support, logo, terms and privacy URLs could not be independently retrieved through that tool. Their routes/assets and existing links were verified from repository code; public reachability and current legal text remain submission checks. No locked Author Media content or private provider account was used.
