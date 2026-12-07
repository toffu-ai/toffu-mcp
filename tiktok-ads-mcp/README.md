# TikTok Ads MCP server by Toffu

TikTok Ads MCP server. Connect Claude, ChatGPT, Cursor or any MCP client to your TikTok Ads
account: read performance, list and inspect entities, and stage changes that
run only after you confirm them.

- Endpoint: `https://mcp.toffu.ai/mcp/tiktok-ads` (streamable HTTP, hosted, nothing to install)
- Auth: OAuth 2.1 + PKCE with Dynamic Client Registration (sign in to Toffu and
  connect TikTok Ads in the consent page), or a Bearer key from
  [no-human signup](../README.md#onboard-with-no-human)
- Every tool on this URL is scoped to TikTok Ads. Other platforms have their own
  URL; see the [list of platforms](../README.md#one-url-per-ad-platform).

## Install

Claude Code:

```bash
claude mcp add --transport http toffu-tiktok-ads https://mcp.toffu.ai/mcp/tiktok-ads
```

Claude (web and desktop): Settings → Connectors → Add custom connector → URL
`https://mcp.toffu.ai/mcp/tiktok-ads`.

ChatGPT (developer mode): Settings → Apps → Create, MCP server URL
`https://mcp.toffu.ai/mcp/tiktok-ads`, authentication OAuth.

Cursor (`~/.cursor/mcp.json`), VS Code (`.vscode/mcp.json`, key `servers`) and
other clients:

```json
{
  "mcpServers": {
    "toffu-tiktok-ads": {
      "type": "http",
      "url": "https://mcp.toffu.ai/mcp/tiktok-ads"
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
    "toffu-tiktok-ads": { "httpUrl": "https://mcp.toffu.ai/mcp/tiktok-ads" }
  }
}
```

## Tools

- `get_account_context`: the owner's rules and the connected accounts (call first)
- `query_campaign_performance`: spend, clicks, conversions and other metrics in one table
- `list_campaigns`: list campaigns
- `list_ad_sets`: list ad groups
- `list_ads`: list ads
- `propose_create_campaign`: stage a new campaign
- `propose_create_ad_set`: stage a new ad group
- `propose_create_ad`: stage a new ad
- `propose_update_campaign`: stage an edit to one campaign
- `apply_change`: run a proposal after you confirm it
- `undo_change`: revert an applied change
- `send_feedback`: report a failed operation

A `propose_*` tool stores a preview and changes nothing. The change runs only
when you confirm it and the agent calls `apply_change`; `undo_change` reverts it.

## Example prompts

- Show my TikTok Ads campaigns for the last 7 days with spend, CPM and conversions.
- List the ad groups in my top TikTok campaign with clicks and cost per result.
- Propose lowering the budget of my worst TikTok campaign by 30%.
- Propose a new TikTok campaign for traffic with a $50 daily budget.
