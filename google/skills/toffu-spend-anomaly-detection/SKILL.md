---
name: toffu-spend-anomaly-detection
description: "Finds spend anomalies across all connected ad platforms: sudden spikes, drops to zero and slow drift. Use when the user asks \"did anything unusual happen in spend\", \"why did spend spike\" or \"run a morning check\". Don't use for a full account review (use toffu-ad-account-audit)."
---

Use the Toffu tools. Never apply a change the user has not confirmed.

The Toffu tools come from the Toffu MCP server (`https://mcp.toffu.ai/mcp`) and read the user's live ad accounts. If they are not loaded, ask the user to connect Toffu in Gemini first.

1. Call `get_account_context`. If a platform has several accounts, ask which one. Pass them to `query_campaign_performance` as `account_ids`, a map such as `{"google_ads": "1234567890"}`, and to the other tools as `platform` and `account_id`.
2. Read data with `query_campaign_performance` (daily rows: `time_increment` "1"), `list_campaigns`, `list_ad_sets` and `list_ads`.
3. To change something, call `propose_update_campaign`, `propose_update_ad_set` or `propose_update_ad`, and show the preview. Call `apply_change` only after the user confirms that change.

`list_campaigns` gives the current status only, with no change history: say "paused now", without a time or a person.

# Cross-Channel Spend Anomaly Detection

The numbers below are starting points, not platform rules: tune them to the account and say so when you use them.

Use when the user asks "anything weird in spend yesterday", "did anything spike", "is everything pacing", "anomalies", or wants a daily morning sanity check across Google Ads, Meta Ads, LinkedIn Ads, TikTok Ads. This is the first thing an agency lead checks before standup.

## What counts as an anomaly

Compare yesterday's spend per (account, campaign) to the trailing-14-day median for the same weekday slot:

1. **Spike**: yesterday > 1.5x median AND absolute delta > $100. Could be a budget bug, a runaway bid, a Smart Bidding excursion, or an unexpected promo.
2. **Drop-to-zero**: median > $20 AND yesterday == 0. Account suspended, payment failed, campaign accidentally paused, daily budget exhausted before midnight.
3. **Slow drift**: 7-day moving average up > 25% vs prior 7-day moving average. Less urgent but a brief should mention it.

Weekday-aware comparison matters. Saturday spend is structurally different from Tuesday. Don't use a single trailing-N-day mean.

## Procedure

1. Pull yesterday's per-campaign spend in its own query (yesterday as the start and the end date), one platform at a time. Then pull the prior 14 days as daily rows, also one platform at a time. An answer with daily rows holds at most 500 rows, in date order, so a cut answer loses the newest days. When the result has a `note` that says how many rows there are in total, split the dates into shorter parts, query each and join the rows.
   - Call a campaign's spend zero only when yesterday's query for that platform was complete: no cut in `note`, the platform is not under `failures`, and its `computed_from` text does not say "failed:" or that other accounts "need account_ids". Otherwise say that yesterday could not be read for that platform.
2. For each (account, campaign), compute the weekday-matched median (e.g., last 2 Tuesdays if yesterday was Tuesday).
3. Apply the three rules above.
4. Cross-reference against status: if `list_campaigns` shows a campaign paused now, report its drop as "paused now", not as an anomaly.

## Output format

Three sections, in this order:

**Critical (act today)**: drops to zero on accounts spending > $200/day. Bullet per anomaly with the diagnostic ("spend hit the daily budget: raise it" / "no delivery: check the account's status and billing").

**High (review today)**: spikes above 1.5x median, absolute delta > $500.

**Watch (mention in weekly)**: drift, smaller spikes.

Lead with the headline: "X critical, Y high, Z watch. Total unexpected spend yesterday: $N." If empty: "Nothing unusual."

## Pitfalls

- New campaigns don't have 14 days of history. Skip them or flag as "new — no baseline" — don't false-positive every launch.
- Account-level vs campaign-level: detect at campaign level so a budget shift between two campaigns in the same account isn't reported as both a spike AND a drop.
- Currency mixing kills the dollar-threshold logic. Apply the $100/$500 cutoffs per currency (or ask the user for an exchange rate), and never sum spend across currencies.
- Don't alert on weekend spend dropping. Most accounts intentionally taper. Use weekday-matched medians.
