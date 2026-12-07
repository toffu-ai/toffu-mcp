# Meta Ads MCP server by Toffu

Meta Ads (Facebook Ads and Instagram Ads) MCP server. Connect Claude, ChatGPT, Cursor or any MCP client to your Meta Ads
account: read performance, list and inspect entities, and stage changes that
run only after you confirm them.

- Endpoint: `https://mcp.toffu.ai/mcp/meta-ads` (streamable HTTP, hosted, nothing to install)
- Auth: OAuth 2.1 + PKCE with Dynamic Client Registration (sign in to Toffu and
  connect Meta Ads in the consent page), or a Bearer key from
  [no-human signup](../README.md#onboard-with-no-human)
- Every tool on this URL is scoped to Meta Ads. Other platforms have their own
  URL; see the [list of platforms](../README.md#one-url-per-ad-platform).

## Install

Claude Code:

```bash
claude mcp add --transport http toffu-meta-ads https://mcp.toffu.ai/mcp/meta-ads
```

Claude (web and desktop): Settings → Connectors → Add custom connector → URL
`https://mcp.toffu.ai/mcp/meta-ads`.

ChatGPT (developer mode): Settings → Apps → Create, MCP server URL
`https://mcp.toffu.ai/mcp/meta-ads`, authentication OAuth.

Cursor (`~/.cursor/mcp.json`), VS Code (`.vscode/mcp.json`, key `servers`) and
other clients:

```json
{
  "mcpServers": {
    "toffu-meta-ads": {
      "type": "http",
      "url": "https://mcp.toffu.ai/mcp/meta-ads"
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
    "toffu-meta-ads": { "httpUrl": "https://mcp.toffu.ai/mcp/meta-ads" }
  }
}
```

## Tools

- `get_account_context`: the owner's rules and the connected accounts (call first)
- `query_campaign_performance`: spend, clicks, conversions and other metrics in one table
- `creative_report`: creative performance across ads
- `account_health`: opportunity score, pixel quality and catalogs
- `propose_ab_test`: stage an A/B test
- `list_campaigns`: list campaigns
- `list_ad_sets`: list ad sets
- `list_ads`: list ads
- `propose_create_campaign`: stage a new campaign
- `propose_create_ad_set`: stage a new ad set
- `propose_create_ad`: stage a new ad
- `propose_update_campaign`: stage an edit to one campaign
- `propose_update_ad_set`: stage an edit to one ad set
- `propose_update_ad`: stage an edit to one ad
- `propose_delete_campaign`: stage the removal of one campaign
- `propose_delete_ad_set`: stage the removal of one ad set
- `propose_delete_ad`: stage the removal of one ad
- `apply_change`: run a proposal after you confirm it
- `undo_change`: revert an applied change
- `send_feedback`: report a failed operation

A `propose_*` tool stores a preview and changes nothing. The change runs only
when you confirm it and the agent calls `apply_change`; `undo_change` reverts it.

## Example prompts

- Show my Meta campaigns for the last 7 days with spend, ROAS and cost per purchase.
- Which Facebook and Instagram ad creatives have the best CTR this month? Use the creative report.
- Check my Meta account health: opportunity score, pixel quality and catalog issues.
- Propose an A/B test of my two best ads in the top ad set, and show the preview before anything runs.
