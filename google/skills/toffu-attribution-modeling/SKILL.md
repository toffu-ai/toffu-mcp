---
name: toffu-attribution-modeling
description: "Explains marketing attribution: attribution models, windows, incrementality tests and media mix models. Use when the user asks \"why do Google and Meta report different conversions\", \"which attribution model should I trust\" or \"what is this channel's real impact\". Don't use for finding faults in the conversion data (use toffu-conversion-data-check)."
---

Use the Toffu tools. Never apply a change the user has not confirmed.

The Toffu tools come from the Toffu MCP server (`https://mcp.toffu.ai/mcp`) and read the user's live ad accounts. If they are not loaded, ask the user to connect Toffu in Gemini first.

1. Call `get_account_context`. If a platform has several accounts, ask which one. Pass them to `query_campaign_performance` as `account_ids`, a map such as `{"google_ads": "1234567890"}`, and to the other tools as `platform` and `account_id`.
2. Read data with `query_campaign_performance` (daily rows: `time_increment` "1"), `list_campaigns`, `list_ad_sets` and `list_ads`.
3. To change something, call `propose_update_campaign`, `propose_update_ad_set` or `propose_update_ad`, and show the preview. Call `apply_change` only after the user confirms that change.

# Marketing Attribution Methodology

The numbers below are starting points, not platform rules: tune them to the account and say so when you use them.

## Attribution Model Comparison

### Rule-Based Models
- **Last-click**: all credit to the final touchpoint. Simple but biases toward bottom-funnel channels.
- **First-click**: all credit to the first touchpoint. Highlights acquisition channels but ignores nurturing.
- **Linear**: equal credit to all touchpoints. Fair but undifferentiating.
- **Time-decay**: more credit to touchpoints closer to conversion. Good for short sales cycles.
- **Position-based (U-shaped)**: 40% first, 40% last, 20% distributed across middle. Balances acquisition and closing.

### Algorithmic Models
- **Data-driven attribution** (GA4, Google Ads): uses machine learning on your data to distribute credit.
- Requires sufficient conversion volume (typically 300+ conversions/month for reliability).
- More accurate than rule-based but less transparent — treat as a black box.

## Incrementality Testing
- Attribution models measure correlation. Incrementality measures causation.
- **Geo-holdout tests**: suppress a channel in test markets. Compare conversion rates to control markets.
- **Ghost ads / PSA tests**: serve a public service ad to the control group instead of your ad.
- **Conversion lift studies**: platform-native (Meta, Google). Randomized control/exposed groups.
- Run incrementality tests quarterly on your largest spend channels.

## Media Mix Modeling (MMM)
- Regression-based approach using aggregate data (spend, impressions, external factors like seasonality).
- Doesn't require user-level tracking — works in a cookieless world.
- Best for budget allocation decisions across channels at the strategic level.
- Limitations: needs 2+ years of data, slow to reflect rapid changes, expensive to build in-house.

## Cross-Device Tracking
- Users convert across devices. Mobile discovery -> desktop purchase is common.
- Use Google Signals (GA4) for cross-device reporting — requires users to be signed into Google.
- Supplement with CRM data: email-based identity resolution across touchpoints.

## Offline Conversion Import
- Close the loop between online clicks and offline outcomes (phone calls, in-store purchases, closed deals).
- Import offline conversions to Google Ads and Meta via their respective APIs.
- Match on GCLID (Google) or FBCLID (Meta). Automate the upload pipeline.
- Offline data dramatically improves algorithmic bidding for lead-gen businesses.

## Attribution Window Selection
- Shorter windows (7-day click) are more conservative but may undercount longer journeys.
- Longer windows capture more conversions but include more noise. Meta offers 1-day and 7-day click windows; Google Ads lets you set 1 to 90 days.
- Match the window to your typical sales cycle: short for impulse buys, the longest the platform allows for long B2B cycles.
