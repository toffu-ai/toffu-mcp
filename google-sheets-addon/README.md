# Toffu for Google Sheets

An editor add-on (Apps Script). It sends the selected range and a question to
Toffu's MCP server (`https://mcp.toffu.ai/mcp`) as the signed-in user, and
writes the answer to the cell to the right of the selection.

```
src/       the Apps Script project: Code.gs, Mcp.gs, Auth.gs, Sidebar.html, appsscript.json
test/      Node tests with an in-memory sheet
listing/   Marketplace text and images, and the script that makes the images
```

## Behaviour

- `send_message` starts the question. A long one returns `working`, and the panel
  collects the answer with `get_task_result` every 10 seconds, for up to 20 minutes.
- Every request carries `X-Toffu-Read-Only: 1`. Cells can hold text from other
  people, so the server must refuse every change during these runs. **Do not
  publish before `mcp.toffu.ai` supports this header**: an older server ignores it.
- A failed check for the answer (network, restart, HTTP 429 or 5xx) does not end the
  wait: the question is already paid for.
- More than 5,000 cells is an error, not a silent cut. More than one block of cells too.
- Hidden rows and columns, and rows hidden by the sheet's filter, are left out and
  counted in the panel. Rows hidden only by a filter view are still sent: Apps
  Script cannot see a filter view.
- Answers are stored as text, so one that starts with `=` never runs as a formula.
- Sign-in is OAuth with PKCE against `mcp.toffu.ai`, as a public client:
  the user never handles a key. The add-on registers itself at the first
  sign-in and keeps the client ID in script properties. The tokens are in the user's own
  user properties, are renewed under a lock (a refresh token works once), and never
  reach the panel. Sign out removes them from Google; the connection itself is removed
  in Toffu.

## Test

```bash
node --test google-sheets-addon/test/addon.test.mjs
# side panel flows in Chrome, and the listing images; needs playwright
NODE_PATH=<folder>/node_modules node google-sheets-addon/listing/render.mjs
```

## Before publication

- `mcp.toffu.ai` supports `X-Toffu-Read-Only` (see Behaviour).
- https://toffu.ai/privacy names this add-on: the selected cells, the range name and
  the question go to Toffu.
- New screenshots from a real sheet.

## Publish (needs the Google account that will own the app)

1. Create a standard Google Cloud project with billing on. Enable the Apps Script
   API and the Google Workspace Marketplace SDK.
2. In `google-sheets-addon/src`, run `npx @google/clasp login`, then
   `npx @google/clasp create-script --type standalone --title "Toffu: AI Marketing Agent"`,
   check that `appsscript.json` is unchanged, and run `npx @google/clasp push`.
3. In the script's Project Settings, set the Cloud project from step 1.
4. Deploy > Test deployments: try it in a real sheet. Take the screenshots there.
5. OAuth consent screen: external, the three scopes in `listing/listing.md`. The
   Cloud console shows if a scope needs verification; Google approves the listing
   only after that verification.
6. Create a script version. In the Marketplace SDK choose Editor add-on, Sheets,
   and enter the script ID and the version number.
7. Fill the store listing from `listing/listing.md` and submit. The choice of
   public or private cannot be changed later.
