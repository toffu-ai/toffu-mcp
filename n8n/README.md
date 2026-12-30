# Toffu in n8n

Connect n8n to your ad accounts through Toffu's hosted MCP server
(`https://mcp.toffu.ai/mcp`). There is no node to install: n8n's own **MCP Client
Tool** node (for AI agents) and **MCP Client** node (for a fixed step) connect to it.

## Connect

1. Create a Toffu account at [toffu.ai](https://toffu.ai) and connect your ad platforms.
2. In n8n, add an **MCP Client Tool** or **MCP Client** node.
3. Server transport: **HTTP Streamable**. Endpoint: `https://mcp.toffu.ai/mcp`.
4. Authentication: **MCP OAuth2**. In the new credential, keep
   **Register Client Automatically** on, set the server URL to `https://mcp.toffu.ai/mcp` and select **Connect**.
5. Sign in to Toffu, choose the workspace and select **Allow**.

n8n registers itself, so there is no client ID or key to copy. A self-hosted n8n needs an HTTPS
address for the sign-in, unless it runs on localhost.

## Workflow templates

Import a file from `workflows/` (**Import from File** in the workflow menu), then follow
the yellow note on the canvas.

| Template | What it does | Also needs |
| --- | --- | --- |
| [`weekly-google-meta-report.json`](workflows/weekly-google-meta-report.json) | An AI agent compares the last 7 days with the week before on Google Ads and Meta Ads, and posts the report to Slack | OpenAI, Slack |
| [`wasted-search-terms.json`](workflows/wasted-search-terms.json) | Lists Google Ads search terms that spend with no conversions, each with a suggested negative keyword, for a person to review | Slack |
| [`daily-spend-alert.json`](workflows/daily-spend-alert.json) | Compares yesterday's spend with the 7-day average on your connected ad platforms, and messages Slack only when it jumps, stops or a platform cannot be read | Slack |

The three templates only read. None of them changes an ad account.

Good to know:

- `wasted-search-terms.json` hands the analysis to Toffu's agent, which uses Toffu credits.
- `query_campaign_performance` reads the last 7 days when you send no dates. For other periods, send
  both `start_date` and `end_date`.
- `query_campaign_performance` returns at most 500 daily rows (one for each campaign and day) and reads up to
  10 accounts for each platform. `daily-spend-alert.json` tells you in Slack when the rows did not fit (about 60
  active campaigns); then set `platforms` to fewer platforms.
- Outbrain and IDX give no daily data, so the spend alert cannot check them.
- In an agency workspace, name the platforms that only your client workspaces connect. `all` does not include them.
- If you give an AI agent all the tools of the server, it also gets the tools that propose and
  apply changes. In an unattended workflow, use **Tools to Include > Selected** and pick the read
  tools only.

Tested with n8n 3.7.6 (self-hosted).

## Test

```bash
node --test n8n/test/workflows.test.mjs
```
