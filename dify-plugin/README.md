# Toffu for Dify

Toffu is an AI marketing platform connected to a company's ad accounts. This
plugin gives Dify agents and workflows Toffu's campaign tools, through Toffu's
hosted MCP server (`https://mcp.toffu.ai/mcp`).

Source: https://github.com/toffu-ai/toffu-mcp/tree/main/dify-plugin

## Tools

| Tool | What it does |
| --- | --- |
| Get Account Context | Connected ad accounts and the rules set in Toffu (conversion events, targets, currency). Read-only. |
| List Campaigns | Campaigns on one platform, with ids, names and status. Read-only. |
| Query Campaign Performance | Spend, impressions, clicks, conversions and value by campaign across every connected platform, in one table. Read-only. |
| Propose Campaign Update | Stages a budget, status or name change for one campaign and returns a current-to-new preview. Changes nothing. |
| Apply Change | Runs a proposal after you confirm its preview. Proposals expire after 1 hour. An applied change is final: to revert it, propose the opposite change. |

Platforms: Google Ads, Meta Ads, LinkedIn Ads, Microsoft Advertising, TikTok
Ads, Pinterest Ads, Reddit Ads, X Ads and DV360, as connected in your Toffu
workspace.

## Setup

1. Sign in to Toffu at https://toffu.ai and connect your ad accounts under
   Integrations.
2. In Toffu, open Integrations, click the API Key card and create a key named
   after this Dify app.
3. In Dify, install the Toffu plugin, open it under Tools and paste the key in
   Toffu API key.
4. Optional, for changes: in Toffu, open AI Settings and turn on "Allow changes
   from connected clients". Reads work without it.

## Usage

Add the tools to an agent or a workflow, then ask, for example:

- "List my Google Ads campaigns."
- "How did my campaigns do in the last 7 days?"
- "Propose a 10% budget increase for my top campaign."

A proposal is only a preview. The ad account changes only when Apply Change
runs with that proposal's id, after you confirm it.

## Connection requirements

- Outbound HTTPS to `mcp.toffu.ai`.
- A Toffu account with at least one connected ad account.
- A Toffu API key. Revoke it any time in Toffu under Integrations, API Key.

## Privacy

See [PRIVACY.md](PRIVACY.md) and https://toffu.ai/privacy.
