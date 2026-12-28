# Workspace Marketplace listing

Rules: https://developers.google.com/workspace/marketplace/create-listing (name up
to 50 characters with no Google product name, short description up to 200,
detailed description under 16,000).

- **Application name:** Toffu: AI Marketing Agent
- **Short description:** Select cells, ask a question about your ads, and get the answer in the sheet. Toffu can also read your connected ad accounts.
- **Category:** the marketing category if the form has one, else the closest business category
- **Pricing:** Free of charge with paid features (the add-on is free; it needs a Toffu account, and questions use that account's credits)
- **Terms of service:** https://toffu.ai/terms
- **Privacy policy:** https://toffu.ai/privacy
- **Support:** https://toffu.ai/support
- **Icons:** `icon-32.png`, `icon-48.png`, `icon-96.png`, `icon-128.png`
- **Banner:** `banner-220x140.png`
- **Screenshots (1280x800):** `screenshot-1-explain.png`, `screenshot-2-draft.png`, `screenshot-3-key.png`

The screenshots show the real side panel next to a drawn grid with invented
numbers. Google asks for screenshots that show the app accurately: after the
test deployment, take the same three in a real sheet and use those.

## Detailed description

```
Toffu is an AI marketing agent. This add-on brings it into your spreadsheet.

Open the add-on from the Extensions menu. Select the cells you want to ask about, write a question in the side panel, and click Ask Toffu. The answer appears in the side panel and is written to the cell next to your selection.

What you can ask
- Why did cost per lead go up in week 3?
- Which campaigns in this list should I look at first?
- Compare these results with what my connected ad account shows.

How it works
- Toffu reads the cells you selected. When they do not explain the answer, it can read the ad accounts you connected in Toffu.
- If you ask for a change, the answer is a written draft. To make the change, ask for it in Toffu at toffu.ai and approve it there.
- Hidden and filtered rows are left out, so the answer is about what you see.
- The add-on only reads. It does not change your ad accounts.
- A cell that has content is replaced only after you click Replace.

What you need
- A Toffu account and a Toffu key. To create the key, open toffu.ai/integrations, click the MCP Server card, type a name and click New key. Then paste the key in the side panel.
- Questions use the credits of your Toffu account.

Your data
- The add-on works only in the spreadsheet where you open it.
- When you click Ask Toffu, your question, the selected cells and the name of the range go to Toffu. No sheet data is sent before that click. When you save your key, the add-on sends it to Toffu to check it.
- Your key is stored in your own Google user properties for this add-on. You can remove it from the side panel.

Limits: up to 5,000 cells for each question. A long question can take several minutes; keep the side panel open.
```

## Test instructions for Google's reviewer

```
You need no ad account. This login is already connected to a test ad account.
Email:
Password:

1. Sign in at https://toffu.ai with this login.
2. Open https://toffu.ai/integrations, click the MCP Server card, type "review" as the key name and click New key. Copy the key.
3. In a spreadsheet, open Extensions > Toffu: AI Marketing Agent > Ask about the selected range. Paste the key and click Save key.
4. Type a few cells, for example campaign names and costs, select them, and ask one of these:
   - Which of these campaigns costs the most?
   - List my campaigns.
   - How did my campaigns do in the last 7 days?
The answer is written to the cell to the right of the selection. The add-on makes no change to an ad account.
```

The founder types the email and password; they are the ones in the ChatGPT plugin listing.

## OAuth scopes and why

| Scope | Why |
| --- | --- |
| `spreadsheets.currentonly` | Read the selected cells and write the answer in the open spreadsheet only |
| `script.container.ui` | Show the side panel and the menu |
| `script.external_request` | Send the question and the selected cells to `mcp.toffu.ai` |
