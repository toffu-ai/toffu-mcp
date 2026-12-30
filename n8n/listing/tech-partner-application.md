# n8n Tech Partner application

Form: https://n8n.io/partners/tech/ > **Apply as a Tech Partner**. The partner team answers in 5 business days.

| Field | Answer |
| --- | --- |
| Program | Tech Partner (integration, MCP, models, platform) |
| Company | Toffu |
| Company website | https://toffu.ai |
| Role | Founder or executive |
| Territories | Europe, Middle East and Africa (EMEA) |
| How do you want to partner? | MCP and agent protocols |
| Do your customers use n8n today? | Not that we know of |
| Experience with n8n | We have built workflows or prototypes |
| Is there an n8n node already? | No, or not sure |
| Reach | None of these yet |
| Owner | One person, part-time |
| Shared upside | Usage of our product through n8n |
| Partner program | No partner program |
| Customer or deal driving this | (empty) |
| Privacy consent | the person who submits ticks it |

## What would you build or connect first?

Our hosted MCP server, https://mcp.toffu.ai/mcp, in n8n's MCP server list. We found no server there for Google Ads, Meta Ads or TikTok Ads. Toffu covers these and LinkedIn, Microsoft, Reddit, Pinterest, X and DV360 with one sign-in, so one connection gives an n8n agent a company's ad data across platforms.

It works in n8n today with no code: we connected it on n8n 3.7.6 with the MCP Client Tool node and MCP OAuth2 (dynamic client registration, PKCE) and read live campaign data.

Three workflow templates are ready, all read-only:
1. A weekly Google Ads and Meta Ads report to Slack, written by an AI agent.
2. Wasted Google Ads search terms, with suggested negative keywords for a person to review.
3. A daily alert when spend jumps or stops on the connected ad platforms.

Templates and setup: https://github.com/toffu-ai/toffu-mcp/tree/main/n8n
Official MCP Registry name: ai.toffu/toffu

We can give your team a test login that is already connected to a test ad account.
