# Toffu MCP

[Toffu](https://toffu.ai) is an AI marketing platform for agencies and advertisers. You connect your ad accounts to a Toffu workspace once, and this MCP server gives a Copilot Studio agent tools to work with them: compare results across Google Ads, Meta Ads, LinkedIn Ads, Microsoft Advertising, TikTok Ads and other connected platforms, find ads that are wearing out, and prepare campaign changes as previews.

## Publisher: Toffu AI, Inc.

## Prerequisites

- A Toffu account. You can create one at [toffu.ai](https://toffu.ai).
- An ad account connected in your Toffu workspace. The ad platform tokens stay in Toffu; the agent does not receive them.
- A Copilot Studio agent with generative orchestration turned on.
- To change campaigns: **MCP write access** in Toffu (AI Settings). In a workspace you create in Toffu it is off until an owner or admin turns it on. In a workspace that an AI assistant created for you, or that you create on the connect page, it is on from the start. A client workspace also has it when its agency turned it on.

## Supported Operations

### Toffu MCP server

One Streamable HTTP endpoint. The agent reads the current tool list from the server. The main tools:

| Job | Tools |
| --- | --- |
| Read the workspace's connected accounts, goals and rules. Call this first | `get_account_context` |
| Compare spend, results, CPA and ROAS by campaign and date range, across platforms | `query_campaign_performance` |
| List campaigns, ad sets (ad groups) and ads | `list_campaigns`, `list_ad_sets`, `list_ads` |
| Meta Ads only: results per creative, opportunity score, pixel quality and catalog problems | `creative_report`, `account_health` |
| Prepare a new, changed or deleted campaign, ad set or ad as a preview | `propose_create_*`, `propose_update_*`, `propose_delete_*` |
| Prepare a budget or status change that can be undone (Google Ads, Meta Ads) | `propose_change` |
| Run a preview, or undo a budget or status change | `apply_change`, `undo_change` |
| Give a longer task to Toffu's own agent and collect the answer | `send_message`, `get_task_result` |

## Obtaining Credentials

There is no key, client ID or secret to enter. Creating the connection takes you to a Toffu page.

- **You already use Toffu:** select **Sign in** first, then pick the workspace if you belong to more than one.
- **You are new to Toffu:** select **Connect**. This creates a new workspace with MCP write access on.

The connection uses OAuth 2.0 with PKCE and renews its token while you use it. After 90 days without use, sign in again.

## Getting Started

1. In Copilot Studio, add Toffu MCP to your agent as a tool and create the connection.
2. Check that the workspace you chose has a connected ad account.
3. Try one of these:
   - "How did my campaigns do in the last 7 days?"
   - "Which campaigns spent money last month without a conversion?"
   - "Which Meta ads have falling results?"
   - "Prepare a 10% budget increase for my best campaign and show me the preview."

## Known Issues and Limitations

- **A change touches a live ad account and can change spend.** A `propose_*` tool only stores a preview, which expires after one hour. `apply_change` runs it.
- **Confirmation happens in the agent.** The server tells the agent to run `apply_change` only after you confirm the preview, but it does not check that you did. For an agent that runs without a person, leave MCP write access off.
- **Undo is limited.** `undo_change` reverts budget and status changes made with `propose_change`, for 24 hours, and only while the ad account still holds the values that change wrote. Other changes have no undo, and a delete is permanent.
- **One workspace for each connection.** To work in another workspace, create another connection.
- **Platform limits apply.** Results depend on what the connected ad accounts and the ad platforms' own APIs allow.

## Frequently Asked Questions

### Which ad accounts can the agent see?

Those connected to the Toffu workspace you chose when you created the connection. If it is an agency workspace, also the accounts of its client workspaces.

### Can I use the agent for reporting only?

Yes. With MCP write access off, the reporting and list tools still work, and Toffu refuses the tools that prepare or run changes.

## Deployment Instructions

To deploy this as a custom connector, use the [Power Platform connectors CLI](https://learn.microsoft.com/connectors/custom-connectors/paconn-cli):

```
paconn create --api-def apiDefinition.swagger.json --api-prop apiProperties.json --icon icon.png
```

The OAuth client `microsoft-copilot-studio` is a public PKCE client that Toffu registered for Power Platform's global consent redirect (`https://global.consent.azure-apim.net/redirect`). It has no secret.

## Support

- Email: [support@toffu.ai](mailto:support@toffu.ai)
- Agent guide: [toffu.ai/agents](https://toffu.ai/agents)
- Privacy policy: [toffu.ai/privacy](https://toffu.ai/privacy)
- Terms of use: [toffu.ai/terms](https://toffu.ai/terms)
