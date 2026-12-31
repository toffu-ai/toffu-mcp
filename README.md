# Toffu MCP Server

Toffu is a full AI marketing platform your agent can run end to end: ad accounts
(Google, Meta, LinkedIn), analytics, content, campaigns, and reports. This repo
describes Toffu's hosted MCP server and how an agent connects to it.

- Hosted endpoint: `https://mcp.toffu.ai/mcp` (streamable HTTP)
- Human guide: https://toffu.ai/agents
- Machine docs: https://toffu.ai/llms.txt

## Onboard with no human

An agent can create an account and get a key in a single call, no email
required:

```bash
curl -X POST https://mcp.toffu.ai/agent/signup \
  -H 'content-type: application/json' \
  -d '{"company_name": "Acme"}'
```

The response includes `api_key` and `company_id`. Pass a real `email` to make
the account claimable by a human later.

## Cost

A workspace that an agent or assistant creates (with the call above, or when it
first connects by OAuth) needs no card. It starts with free credits and stays
free until the first of these:

- the free credits run out. A read costs 2 credits; a `send_message` task costs
  more, depending on its size.
- it was used on 5 different days (UTC). A day counts only when a read, a live
  change or a `send_message` task succeeded.

A tool result carries a notice on day 4 and on day 5. From the next day of use,
reads, live changes and `send_message` do not run. They return
`"status": "plan_required"` with a message on how to continue. Show it to the user and
do not retry in a loop. Free credits that are left after the 5 days no longer
count.

When the credits run out first, the same answer comes for reads and
`send_message`. Live changes usually keep working until the 5 days are used; in
some workspaces that Claude creates, a change uses credits and stops then too.

A workspace that a person created on toffu.ai has no 5-day limit. It uses the
credits of its own plan: https://toffu.ai/pricing

## Connect

Add Toffu as an MCP server in your client with the key as a Bearer token, then
reload the client so its tools load. Do not hand-roll JSON-RPC.

Claude Code:

```bash
claude mcp add --transport http toffu https://mcp.toffu.ai/mcp \
  --header "Authorization: Bearer <api_key>"
```

Claude Code plugin (the server and the 16 [skills](#agent-skills); signs in with OAuth on first use):

```
/plugin marketplace add toffu-ai/toffu-mcp
/plugin install toffu@toffu
```

`claude-directory/` is the same plugin packaged for Claude's plugin directory, with
its own README and copies of the skills. Edit a skill in `skills/`, then run
`python3 build_claude_directory.py`.

Generic client config (Claude Desktop, Cursor, etc.):

```json
{
  "mcpServers": {
    "toffu": {
      "type": "streamable-http",
      "url": "https://mcp.toffu.ai/mcp",
      "headers": { "Authorization": "Bearer <api_key>" }
    }
  }
}
```

Toffu also supports OAuth 2.1 + PKCE with Dynamic Client Registration for
clients that prefer a consent flow.

Rakazo and other [Agent Plugins](https://agent-plugins.org) hosts read
`plugin.json` and `mcp.json` at the repository root. They hold no secret:
after install, click **Sign in** and Toffu's OAuth flow connects your account.

Google Antigravity reads `.antigravity-plugin/plugin.json` and `mcp_config.json`
(the Toffu server and the 16 skills below). Install it from the CLI:

```bash
git clone https://github.com/toffu-ai/toffu-mcp && agy plugin install ./toffu-mcp
```

Then run `/mcp`, select the Toffu server (marked `[Auth Needed]`), choose
**Authenticate**, finish the sign-in in your browser and paste the code back
into the terminal.

### n8n

n8n's **MCP Client Tool** and **MCP Client** nodes connect to
`https://mcp.toffu.ai/mcp` with **MCP OAuth2**. Setup steps and three workflow
templates (weekly report, wasted search terms, spend alert) are in [`n8n/`](n8n/README.md).

### Gemini and Gemini Enterprise

`.gemini-plugin/plugin.json` packages the Toffu server (`.mcp.json`) and the 16
skills for the Gemini agent. Google asks for brand-prefixed skill names, so the
copies in `google/skills/` are called `toffu-<name>`; `python3 google/build_skills.py`
builds them from `skills/`.

To add Toffu to Gemini Enterprise yourself as a
[custom MCP server](https://docs.cloud.google.com/gemini/enterprise/docs/connectors/custom-mcp-server/set-up-custom-mcp-server)
(your Google Cloud admin must first allow custom MCP data stores and the domain
`mcp.toffu.ai` in the organization policy, and give you the Discovery Engine
Editor role):

| Field | Value |
| --- | --- |
| MCP server URL | `https://mcp.toffu.ai/mcp` |
| Authorization URL | `https://mcp.toffu.ai/oauth/authorize` |
| Token URL | `https://mcp.toffu.ai/oauth/token` |
| Scopes | `mcp` |
| Enable PKCE Support | on (Toffu requires it) |
| Use HTTP Basic Authentication | off (Toffu reads the client ID from the request body) |
| Client ID | register one, below |
| Client secret | any text: Toffu is a public PKCE client and does not read it |

Register a client ID for Google's redirect URL once:

```bash
curl -X POST https://mcp.toffu.ai/oauth/register \
  -H 'content-type: application/json' \
  -d '{"client_name": "Gemini Enterprise", "redirect_uris": ["https://vertexaisearch.cloud.google.com/oauth-redirect"]}'
```

All actions are off by default in Gemini Enterprise: click **Reload custom
actions**, then turn on the ones you want. Read tools run at once; every tool
that proposes or applies a change asks you to confirm. Ad account changes also
need **AI Settings → MCP write access** in Toffu. In a workspace you create in
Toffu, it is off until an owner or admin turns it on; a client workspace has it
on when its agency workspace does. In a workspace that is
created when Gemini first connects, it is on from the start.

Support: support@toffu.ai · [Privacy](https://toffu.ai/privacy) · [Terms](https://toffu.ai/terms)

### Hermes Agent

Install with `hermes plugins install toffu-ai/toffu-mcp --enable` (or
`hermes plugins install toffu --enable` once the Hermes plugin catalog lists
Toffu), then sign in once with `hermes mcp login toffu`: Hermes opens Toffu's
OAuth consent in your browser and stores the token. What the plugin does:

- Every tool call goes to Toffu's hosted server at `mcp.toffu.ai`, which reads
  the ad accounts you connected in Toffu.
- **AI Settings → MCP write access** in Toffu decides whether changes to ad
  accounts are possible. In a workspace you create in Toffu, it is off until
  an owner or admin turns it on; a client workspace has it on when its agency
  workspace does. In a workspace that your agent creates when it
  first connects, it is on from the start. With it on, a change is first
  stored as a preview, and the agent is told to apply it (`apply_change`) only
  after you confirm. Toffu does not check that you confirmed, so in unattended
  runs a change can be applied without you. A change edits a live ad account
  and can change spend.
- Hermes installs this repository (from the catalog, at the commit the catalog
  pins; from `toffu-ai/toffu-mcp`, at the latest commit) and uses `plugin.json`,
  `mcp.json` and the skills from it. The plugin runs no code and no background
  process. (The `cli/` folder is a separate npm tool that the plugin does not
  use.)
- The skills hold no commands. When the server is not connected, they point to
  the connect section of this README; in Hermes that means
  `hermes mcp login toffu`. The same section also shows an API-key header and
  a sign-up call that other agents use.

### OpenClaw

[`clawhub/toffu-ads`](clawhub/toffu-ads/SKILL.md) is one skill for
[ClawHub](https://clawhub.ai), the OpenClaw skill registry. It connects the
server with `openclaw mcp set` (OAuth, or a key from the sign-up call above
kept in `~/.openclaw/.env`) and runs an account audit, a wasted-spend check and
a pacing report. Once it is published: `openclaw skills install toffu-ads`.

## One URL per ad platform

Each ad platform also has its own endpoint. Its tools are scoped to that
platform, and every platform shares one Toffu sign-in. Each folder has the
install config for each client, the tool list and example prompts.

| Platform | Endpoint and setup |
| --- | --- |
| Google Ads | [`https://mcp.toffu.ai/mcp/google-ads`](google-ads-mcp/README.md) |
| Meta Ads | [`https://mcp.toffu.ai/mcp/meta-ads`](meta-ads-mcp/README.md) |
| LinkedIn Ads | [`https://mcp.toffu.ai/mcp/linkedin-ads`](linkedin-ads-mcp/README.md) |
| Microsoft Ads | [`https://mcp.toffu.ai/mcp/microsoft-ads`](microsoft-ads-mcp/README.md) |
| TikTok Ads | [`https://mcp.toffu.ai/mcp/tiktok-ads`](tiktok-ads-mcp/README.md) |
| DV360 | [`https://mcp.toffu.ai/mcp/dv360`](dv360-mcp/README.md) |
| Reddit Ads | [`https://mcp.toffu.ai/mcp/reddit-ads`](reddit-ads-mcp/README.md) |
| X Ads | [`https://mcp.toffu.ai/mcp/x-ads`](x-ads-mcp/README.md) |
| Pinterest Ads | [`https://mcp.toffu.ai/mcp/pinterest-ads`](pinterest-ads-mcp/README.md) |


## Agent skills

`skills/` holds 16 marketing skills for Claude Code, Cursor, Codex and other
agents. Each one reads the user's live ad accounts through the Toffu tools
(see [Tools](#tools)), and proposes changes that run only after the user confirms them.

```bash
npx skills add toffu-ai/toffu-mcp
```

Separately, the server at `https://mcp.toffu.ai/mcp` delivers the skills
written in your own Toffu workspace, in its parent agency workspace and by you,
through the MCP [Skills extension](https://modelcontextprotocol.io/extensions/skills/overview).
A client that supports the extension lists them next to the tools. In Claude
Code, skills from MCP servers are generally available since 18 December 2026
([changelog](https://claude.com/changelog/skills-from-mcp-servers-are-generally-available)):
type `/` or run `/skills` to see them. Toffu's built-in playbooks are not sent,
and sentences that look like credentials are removed from each skill.

| Skill | Use it for |
| --- | --- |
| `ad-account-audit` | Ranked Google and Meta audit: each finding with its numbers and the money at stake |
| `spend-anomaly-detection` | Spend spikes, drops to zero and drift across platforms |
| `day-of-week-performance` | Whether a weekday is really worse or better, week by week, before an ad schedule change |
| `pacing-report` | Month-to-date pacing and projected month-end spend |
| `budget-allocation` | Where to move budget between platforms and campaigns |
| `meta-ads-creative-fatigue` | Which Meta ads to keep, refresh or stop |
| `meta-breakdown-check` | Whether a Meta placement, age band or gender with a high cost per result should really be excluded, or only tested |
| `meta-learning-limited-check` | Which Meta ad sets are Learning limited or stuck in learning, the cause for each (budget, bid cap, split audiences, a rare event, frequent edits) and the fix |
| `meta-ads-optimization` | Meta creative testing, audiences, budgets and placements |
| `google-ads-strategy` | Google Ads structure, bidding and ad copy |
| `google-bid-target-check` | Whether each Google Smart Bidding target (tCPA, tROAS) holds the campaign back, is looser than your goal, or has too few conversions to judge, and the smallest target step |
| `reporting-best-practices` | Weekly, monthly or client performance reports |
| `attribution-modeling` | Attribution models, windows and incrementality |
| `conversion-data-check` | Whether conversion and ROAS numbers can be trusted: platforms vs store orders, value jumps, tracking gaps |
| `year-in-review` | This year against last year by month and platform, the Black Friday weekend on matched days, and whether the two years can be compared |
| `linkedin-eu-political-check` | LinkedIn campaigns that reach the EU and still carry no political-advertising declaration (rejected on create from 15 December 2026) |

## CLI

For local agents and terminals: `npx toffu signup`, then `npx toffu ask "<task>"`. See [cli/](cli/README.md).

## Google Sheets add-on

[`google-sheets-addon/`](google-sheets-addon/README.md) is the source of an add-on
that asks Toffu about the selected cells and writes the answer into the sheet. It
is not in the Workspace Marketplace yet.

## Tools

- `send_message`: delegate any marketing task in plain language
- `query_campaign_performance`: performance across connected ad platforms
- `creative_report`: Meta Ads creative performance
- `propose_change` / `apply_change` / `undo_change`: staged campaign changes
- `get_account_context`: the owner's rules and connected accounts (call first)
- `account_health`: Meta opportunity score, pixel quality, catalogs
- `propose_ab_test`: stage a Meta A/B test
- `get_task_result`: collect a long `send_message` answer

## Discovery

- Capability doc: https://toffu.ai/.well-known/toffu.json
- llms.txt: https://toffu.ai/llms.txt

## License

The contents of this repository are MIT-licensed. The Toffu service itself is
proprietary; see https://toffu.ai/terms.
