# Toffu for Grok Bot

A Grok Bot that manages ad accounts through Toffu's hosted MCP server.

- `bot.md`: the bot definition (job, instructions, plugin, routines, the
  approval rule before every write).
- `listing.md`: the text for the Grok Bot Directory (grok-bot.directory).

## Tested

Against Toffu's review workspace (sample Google Ads, Meta Ads, Microsoft Ads,
LinkedIn Ads and DV360 accounts) over `https://mcp.toffu.ai/mcp`:

- `get_account_context` lists the connected accounts.
- `list_campaigns` (`platform: google_ads`) returns the campaigns.
- `query_campaign_performance` (7 days, Google Ads and Meta Ads, campaign
  level) returns spend, clicks, conversions and value.
- `propose_change` (Google Ads campaign daily budget 70 to 77 USD) returns a
  `proposal_id` and a current to new preview; nothing changes until
  `apply_change`, which the test did not call.

## Publish

1. In Grok Bot, create a bot from `bot.md`: name, instructions, the MCP plugin
   `https://mcp.toffu.ai/mcp` (sign in to Toffu), and the two routines.
2. Settings, **Share as Template**, choose **Public**, **Publish**, copy the
   link.
3. Submit the link and the text in `listing.md` at
   https://grok-bot.directory/submit.
