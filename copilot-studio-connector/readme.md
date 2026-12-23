# Toffu MCP

[Toffu](https://toffu.ai) is an AI marketing platform for agencies and advertisers. It holds the connections to a workspace's ad accounts, analytics and content channels. The Toffu MCP server lets an agent work in the signed-in user's Toffu workspace: read live performance from Google Ads, Meta Ads, LinkedIn Ads, Microsoft Advertising, TikTok Ads and other connected platforms, check account health and creatives, and stage changes to campaigns, ad sets, ads and budgets that run only after the user confirms.

## Publisher: Toffu AI, Inc.

## Prerequisites

- A Toffu account. Every call runs as the signed-in user, so the workspaces and ad accounts available are the ones this user can access in Toffu.
- At least one ad account connected in the Toffu workspace. Toffu holds the ad platform tokens; the agent never sees them.
- Microsoft Copilot Studio with generative orchestration, to use the server as a tool of an agent.
- **MCP write access** turned on in Toffu (AI Settings), only if the agent should change campaigns. Without it, the agent can still read data and stage previews.

## Supported Operations

### Toffu MCP server

The Streamable HTTP endpoint of the MCP server. The agent discovers the tools at runtime with `tools/list`. The main tools:

| Area | What the agent can do | Tools |
| --- | --- | --- |
| Context | Read the workspace's connected accounts, goals and rules (called first) | `get_account_context` |
| Performance | Spend, results, ROAS, CPA and other metrics by campaign, ad set or ad, across platforms and date ranges | `query_campaign_performance` |
| Entities | List campaigns, ad sets (ad groups) and ads | `list_campaigns`, `list_ad_sets`, `list_ads` |
| Creatives and health | Meta creative performance and fatigue; Meta opportunity score, pixel quality and catalogs | `creative_report`, `account_health` |
| Changes | Stage a new or changed campaign, ad set, ad, keyword, budget or status as a preview; run it after the user confirms; undo it | `propose_create_*`, `propose_update_*`, `propose_delete_*`, `apply_change`, `undo_change` |
| Delegation | Hand a longer analysis or draft to the Toffu agent and collect the answer | `send_message`, `get_task_result` |

Read tools are annotated as read-only. Tools that change an ad account are annotated as not read-only, so a host that shows tool annotations can ask the user to confirm.

## Obtaining Credentials

The connector uses OAuth 2.0 (authorization code with PKCE) with the Toffu account. No API key, client ID or secret has to be entered by hand.

When you create the connection, Toffu opens in the browser. Sign in with your Toffu account, choose the workspace and allow access. Toffu issues a token for your user, and the connection refreshes it automatically. You sign in again only if you revoke access in Toffu or your account is removed.

If you don't have a Toffu account, sign up at [toffu.ai](https://toffu.ai).

## Getting Started

1. Add Toffu MCP as a tool of your agent and create a connection. Sign in with your Toffu account when prompted.
2. If your workspace has no connected ad account yet, connect one in Toffu.
3. Ask about your campaigns.

Example prompts:

- "List my campaigns."
- "How did my campaigns do in the last 7 days?"
- "Which Meta ads are showing creative fatigue?"
- "Propose a 10% budget increase for my top campaign." The change is a preview until you confirm it.

## Known Issues and Limitations

- **Tools only.** The server exposes MCP tools. It doesn't publish MCP resources or prompts.
- **Streamable HTTP only.** Requests are JSON-RPC `POST` requests to `https://mcp.toffu.ai/mcp`.
- **Live data from the ad platforms.** Data is read through the workspace's Toffu connections, so the permissions and API limits of those platforms apply.
- **Changes are two steps.** A `propose_*` tool returns a preview and changes nothing. Only `apply_change` edits the ad account, and only when MCP write access is on for the workspace. A change edits a live ad account and can change spend.
- **One workspace per connection.** The connection works in the workspace chosen at sign-in. To use another workspace, create another connection.

## Frequently Asked Questions

### Can the agent see data the signed-in user can't?

No. Every call uses the user's own token and is subject to the same access as the Toffu web app.

### Does the agent change campaigns without asking?

Every change is staged as a preview first, and the server instructions tell the agent to apply it only after the user confirms. Changes also need MCP write access to be on for the workspace. A change can be undone with `undo_change` within 24 hours.

## Deployment Instructions

To deploy this connector as a custom connector, use the [Power Platform connectors CLI](https://learn.microsoft.com/connectors/custom-connectors/paconn-cli):

```
paconn create --api-def apiDefinition.swagger.json --api-prop apiProperties.json --icon icon.png
```

The OAuth client `microsoft-copilot-studio` is a public PKCE client registered by Toffu for Power Platform's global consent redirect (`https://global.consent.azure-apim.net/redirect`). It has no secret: if a form asks for one, any value works and Toffu ignores it.

## Support

- Email: [support@toffu.ai](mailto:support@toffu.ai)
- Agent guide: [toffu.ai/agents](https://toffu.ai/agents)
- Privacy policy: [toffu.ai/privacy](https://toffu.ai/privacy)
- Terms of use: [toffu.ai/terms](https://toffu.ai/terms)
