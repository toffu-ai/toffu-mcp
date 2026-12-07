# LinkedIn Ads MCP server by Toffu

LinkedIn Ads MCP server: campaign groups, campaigns and creatives. Connect Claude, ChatGPT, Cursor or any MCP client to your LinkedIn Ads
account: read performance, list and inspect entities, and stage changes that
run only after you confirm them.

- Endpoint: `https://mcp.toffu.ai/mcp/linkedin-ads` (streamable HTTP, hosted, nothing to install)
- Auth: OAuth 2.1 + PKCE with Dynamic Client Registration (sign in to Toffu and
  connect LinkedIn Ads in the consent page), or a Bearer key from
  [no-human signup](../README.md#onboard-with-no-human)
- Every tool on this URL is scoped to LinkedIn Ads. Other platforms have their own
  URL; see the [list of platforms](../README.md#one-url-per-ad-platform).

## Install

Claude Code:

```bash
claude mcp add --transport http toffu-linkedin-ads https://mcp.toffu.ai/mcp/linkedin-ads
```

Claude (web and desktop): Settings → Connectors → Add custom connector → URL
`https://mcp.toffu.ai/mcp/linkedin-ads`.

ChatGPT (developer mode): Settings → Apps → Create, MCP server URL
`https://mcp.toffu.ai/mcp/linkedin-ads`, authentication OAuth.

Cursor (`~/.cursor/mcp.json`), VS Code (`.vscode/mcp.json`, key `servers`) and
other clients:

```json
{
  "mcpServers": {
    "toffu-linkedin-ads": {
      "type": "http",
      "url": "https://mcp.toffu.ai/mcp/linkedin-ads"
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
    "toffu-linkedin-ads": { "httpUrl": "https://mcp.toffu.ai/mcp/linkedin-ads" }
  }
}
```

## Tools

- `get_account_context`: the owner's rules and the connected accounts (call first)
- `query_campaign_performance`: spend, clicks, conversions and other metrics in one table
- `list_campaigns`: list campaign groups
- `list_ad_sets`: list campaigns
- `list_ads`: list creatives
- `propose_create_campaign`: stage a new campaign group
- `propose_create_ad_set`: stage a new campaign
- `propose_create_ad`: stage a new creative
- `propose_update_campaign`: stage an edit to one campaign group
- `propose_update_ad_set`: stage an edit to one campaign
- `propose_update_ad`: stage an edit to one creative
- `propose_delete_campaign`: stage the removal of one campaign group
- `propose_delete_ad_set`: stage the removal of one campaign
- `propose_delete_ad`: stage the removal of one creative
- `apply_change`: run a proposal after you confirm it
- `undo_change`: revert an applied change
- `send_feedback`: report a failed operation

A `propose_*` tool stores a preview and changes nothing. The change runs only
when you confirm it and the agent calls `apply_change`; `undo_change` reverts it.

## Example prompts

- Show my LinkedIn Ads campaign groups with spend, leads and cost per lead for the last 30 days.
- List the campaigns in my largest campaign group with impressions, clicks and CTR.
- Propose raising the daily budget of my best LinkedIn campaign by 20%.
- Propose pausing the creatives with the lowest CTR in that campaign.
