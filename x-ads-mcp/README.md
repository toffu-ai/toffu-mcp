# X Ads MCP server by Toffu

X Ads (Twitter Ads) MCP server. Connect Claude, ChatGPT, Cursor or any MCP client to your X Ads
account: read performance, list and inspect entities, and stage changes that
run only after you confirm them.

- Endpoint: `https://mcp.toffu.ai/mcp/x-ads` (streamable HTTP, hosted, nothing to install)
- Auth: OAuth 2.1 + PKCE with Dynamic Client Registration (sign in to Toffu and
  connect X Ads in the consent page), or a Bearer key from
  [no-human signup](../README.md#onboard-with-no-human)
- Every tool on this URL is scoped to X Ads. Other platforms have their own
  URL; see the [list of platforms](../README.md#one-url-per-ad-platform).

## Install

Claude Code:

```bash
claude mcp add --transport http toffu-x-ads https://mcp.toffu.ai/mcp/x-ads
```

Claude (web and desktop): Settings → Connectors → Add custom connector → URL
`https://mcp.toffu.ai/mcp/x-ads`.

ChatGPT (developer mode): Settings → Apps → Create, MCP server URL
`https://mcp.toffu.ai/mcp/x-ads`, authentication OAuth.

Cursor (`~/.cursor/mcp.json`), VS Code (`.vscode/mcp.json`, key `servers`) and
other clients:

```json
{
  "mcpServers": {
    "toffu-x-ads": {
      "type": "http",
      "url": "https://mcp.toffu.ai/mcp/x-ads"
    }
  }
}
```

With a Bearer key in place of OAuth, add
`"headers": { "Authorization": "Bearer <api_key>" }`.

Gemini CLI (`~/.gemini/settings.json`):

```json
{
  "mcpServers": {
    "toffu-x-ads": { "httpUrl": "https://mcp.toffu.ai/mcp/x-ads" }
  }
}
```

## Tools

- `get_account_context`: the owner's rules and the connected accounts (call first)
- `query_campaign_performance`: spend, clicks, conversions and other metrics in one table
- `list_campaigns`: list campaigns
- `list_ad_sets`: list line items
- `list_ads`: list promoted posts
- `propose_create_campaign`: stage a new campaign
- `propose_create_ad_set`: stage a new line item
- `propose_create_ad`: stage a new promoted post
- `propose_update_campaign`: stage an edit to one campaign
- `propose_update_ad_set`: stage an edit to one line item
- `apply_change`: run a proposal after you confirm it
- `undo_change`: revert an applied change
- `send_feedback`: report a failed operation

A `propose_*` tool stores a preview and changes nothing. The change runs only
when you confirm it and the agent calls `apply_change`; `undo_change` reverts it.

## Example prompts

- Show my X Ads campaigns for last week with spend, engagements and cost per engagement.
- List the line items in my top X campaign with impressions and clicks.
- Propose raising the bid of my best line item by 10%.
- Propose a new X Ads campaign with a $40 daily budget.
