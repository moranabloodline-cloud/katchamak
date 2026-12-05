# Owner checklist — real Grok Bot verification

**Use only the synthetic demonstration project.** No subscription purchase or external account creation was performed. The new production endpoint is still disabled.

## 1. Before opening Grok Bot

- Have an isolated HTTPS staging deployment with migration 0021 applied and the preview enabled. The implementer can carry out those deployment steps once the release environment is selected and approved.
- Import `demo-project.json` as a separate project named **Draftopus — AI Agent Integration Demo**, then save it online. Do not select a private manuscript.
- Install/sign in to Grok Bot using an account you already have access to. If you choose to purchase access later, that purchase is yours to make.

## 2. Ten-minute verification sequence

1. Open **Connect Your AI → Grok Bot → Set up connection**.
2. Open the setup draft, send it, and confirm the bot can add the custom connection. If the application link has no primary bot to target, use Copy setup message.
3. Follow the authorization card. Confirm the Draftopus sign-in, project picker and optional editing checkbox appear.
4. Select only the demo; initially leave editing off. Ask: **“List the projects I authorized and read Chapter 1.”** Confirm the app shows verified activity, not merely an installed connector.
5. Ask to edit. Confirm the read-only authorization does not expose write tools. Reconnect with editing allowed.
6. Ask: **“Create a Codex entry for June Vale based on Chapter 2, then link it from that chapter.”** Verify the real app contains the new entry and link.
7. Ask: **“Change the unique phrase ‘brass compass’ in Chapter 2 to ‘silver compass,’ preserving the rest.”** Verify the edit and recovery entry.
8. Ask it to organize the ferry research and create a publishing preparation card. Check the results.
9. Ask it to prepare the three chapters for compilation. Open Publish and verify the selection. Generate any publication file yourself through the existing export controls; do not treat this as remote export support.
10. Choose **Disconnect → Revoke access** in Draftopus. Ask the bot to read again; it should require reconnection.

Record app version/platform, date, setup behavior, exact failure messages and whether the flow required extra manual steps. Exclude credentials from captures. A passing SDK or Grok Build test does not fill this checklist for Grok Bot.

## 3. After it passes

Confirm publisher details, support/privacy/logo availability and the logo plate. Review the marketplace copy and terms yourself, then approve any submission or public launch separately. Use an actual approved plugin URL only after a real listing exists. Do not announce “one-click” unless the installed-client flow supports that wording.
