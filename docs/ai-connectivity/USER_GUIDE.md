# Connect Your AI

**Preview: real assistant verification is still required.** The new connection service is disabled in production by default.

## 1. Connect Grok Bot

1. Open your project, then **Settings → Connect Your AI**.
2. When the preview is available, choose **Set up connection** on the Grok Bot card.
3. Choose **Open Grok Bot with setup message**, then send that message. Grok Bot must already be installed, signed in and have a primary bot. If the link does not open it, use **Copy setup message** in a Grok Bot conversation.
4. Follow the bot’s authorization card. Sign in to Draftopus, choose the projects it may access, and optionally allow editing.
5. Ask the assistant to list your projects and read the demo project. Use **Refresh access** in Draftopus to check for verified activity.

The setup message contains a public address and instructions, with no password or secret. You authorize access in a browser. Opening an app, creating a key or seeing an installation card does not mean the connection is verified.

This is an assisted setup flow. A marketplace installation button can be added only after approval supplies a real plugin listing and the actual flow is tested.

## 2. What your assistant can do

With read access it can inspect and search your authorized projects, read manuscript passages, consult the Codex and research, inspect plans and chronology, and review publishing settings. With editing access it can create and update notes, organize folders, connect notes, update supported Timeline and Kanban information, and prepare a compilation selection.

Ask for a specific result, for example:

> Compare the three chapters with the Codex and Timeline. List continuity problems with note IDs. Wait for my instructions before correcting them.

> Create a Codex entry for June Vale, then link it from Chapter 2.

> Move the ferry research into a new Harbour sources folder.

PDF, EPUB, DOCX and HTML files still export from **Publish** in the app. The assistant can prepare the selection; it cannot generate or download those files through this connection.

Remote assistants can access only saved online projects. A project stored solely on your device must first use the app’s existing Cloud synchronization. Draftopus itself remains usable without AI; your assistant’s own plan and limits still apply.

## 3. Understand access

- Authorize only the projects you want the assistant to use. Read access covers their notes and supported metadata, including material hidden for presentation; Trash is not returned.
- The editing checkbox is optional. An assistant with read-only access receives no write tools.
- Normal edits do not trigger another Draftopus approval. Your assistant may have its own approval settings.
- Permanent deletion, manuscript wipes and bulk replacement are not offered.
- When someone saves a newer version, the assistant must read it before applying its intended change.

## 4. Disconnect and recover

Open **Manage access**, choose **Disconnect**, then **Revoke access**. This revokes that authorization for every project included in the connection. Requests already in progress may finish; subsequent requests are rejected.

**Recent AI changes** shows operation names, times and save status. For legacy online libraries, **Download previous project** gives a recovery copy. Review it before importing it. Cloud projects retain the existing history workflow under Storage.

An interrupted save should be retried with the same request ID by the assistant. If the outcome is uncertain after another save, inspect the note and recent changes before issuing another edit.

## 5. Verified interface descriptions

The desktop preview shows provider cards, setup instructions, access management and a collapsed **Advanced Settings** section. The 390-pixel mobile viewport stacks the same cards in one column; the page had no horizontal overflow in the visual check. The old Project API controls remain in Advanced Settings. These checks used a synthetic assistant and project, not a customer account or the Grok Bot application.
