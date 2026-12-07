# Pinterest Ads MCP server by Toffu

Pinterest Ads MCP server. Connect Claude, ChatGPT, Cursor or any MCP client to your Pinterest Ads
account: read performance, list and inspect entities, and stage changes that
run only after you confirm them.

- Endpoint: `https://mcp.toffu.ai/mcp/pinterest-ads` (streamable HTTP, hosted, nothing to install)
- Auth: OAuth 2.1 + PKCE with Dynamic Client Registration (sign in to Toffu and
  connect Pinterest Ads in the consent page), or a Bearer key from
  [no-human signup](../README.md#onboard-with-no-human)
- Every tool on this URL is scoped to Pinterest Ads. Other platforms have their own
  URL; see the [list of platforms](../README.md#one-url-per-ad-platform).

## Install

Claude Code:

```bash
claude mcp add --transport http toffu-pinterest-ads https://mcp.toffu.ai/mcp/pinterest-ads
```

Claude (web and desktop): Settings → Connectors → Add custom connector → URL
`https://mcp.toffu.ai/mcp/pinterest-ads`.

ChatGPT (developer mode): Settings → Apps → Create, MCP server URL
`https://mcp.toffu.ai/mcp/pinterest-ads`, authentication OAuth.

Cursor (`~/.cursor/mcp.json`), VS Code (`.vscode/mcp.json`, key `servers`) and
other clients:

```json
{
  "mcpServers": {
    "toffu-pinterest-ads": {
      "type": "http",
      "url": "https://mcp.toffu.ai/mcp/pinterest-ads"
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
    "toffu-pinterest-ads": { "httpUrl": "https://mcp.toffu.ai/mcp/pinterest-ads" }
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
- `propose_update_ad_set`: stage an edit to one ad group
- `propose_update_ad`: stage an edit to one ad
- `apply_change`: run a proposal after you confirm it
- `undo_change`: revert an applied change
- `send_feedback`: report a failed operation

A `propose_*` tool stores a preview and changes nothing. The change runs only
when you confirm it and the agent calls `apply_change`; `undo_change` reverts it.

## Example prompts

- Show my Pinterest Ads campaigns for the last 30 days with spend, saves and conversions.
- List the ad groups in my top Pinterest campaign with CTR and cost per conversion.
- Propose pausing the Pinterest ad with the lowest CTR.
- Propose a new Pinterest campaign for my best-selling product line.
