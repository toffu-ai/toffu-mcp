---
name: toffu-meta-ads-creative-fatigue
description: "Finds tired Meta ads from frequency, CTR decline and CPA drift, and says which to keep, refresh or stop. Use when the user asks \"which ads should I refresh\", \"is this ad fatigued\" or \"why is Meta performance dropping\". Don't use for planning creative tests or audiences (use toffu-meta-ads-optimization)."
---

Use the Toffu tools. Never apply a change the user has not confirmed.

The Toffu tools come from the Toffu MCP server (`https://mcp.toffu.ai/mcp`) and read the user's live ad accounts. If they are not loaded, ask the user to connect Toffu in Gemini first.

1. Call `get_account_context`. If a platform has several accounts, ask which one. Pass them to `query_campaign_performance` as `account_ids`, a map such as `{"google_ads": "1234567890"}`, and to the other tools as `platform` and `account_id`.
2. Read data with `query_campaign_performance` (daily rows: `time_increment` "1"), `list_campaigns`, `list_ad_sets` and `list_ads`.
3. To change something, call `propose_update_campaign`, `propose_update_ad_set` or `propose_update_ad`, and show the preview. Call `apply_change` only after the user confirms that change.

Pull ad rows with `query_campaign_performance` `level` "ad" and `platforms` ["meta_ads"], once for the last 7 days and once for the last 30. CTR = clicks / impressions; CPA = spend / conversions. Read each ad's status from `list_ads`.

# Meta Ads Creative Fatigue Detection

The numbers below are starting points, not platform rules: tune them to the account and say so when you use them.

Use when the user asks "which ads are tired", "what should we refresh", "why is performance dropping", "creative fatigue audit", or wants a kill/keep/refresh recommendation per ad.

## Signal stack (all three must be checked, not just frequency)

1. **Frequency**: impressions per unique reached user over the last 30 days. Read `frequency` from the 30-day ad rows. Flag at >= 3.0 for prospecting, >= 5.0 for retargeting (ask the user which ad sets are retargeting if the names do not say).
2. **CTR decay**: compare last-7-day CTR to trailing-30-day CTR. Decay >= 25% is a fatigue signal even when frequency is fine.
3. **CPA drift**: last-7-day CPA vs trailing-30-day CPA. Drift >= 30% upward, with conversions > 0 in both windows, confirms fatigue. Drift on a base of 0 conversions is noise.

A single signal is suggestive. Two signals = confirmed fatigue. Three = act today.

## Procedure

1. Call `query_campaign_performance` twice with `level` "ad" and `platforms` ["meta_ads"]: once with `start_date`/`end_date` for the last 7 days, once for the last 30. Each row has `ad_id`, `ad_name`, `spend`, `impressions`, `reach`, `frequency`, `clicks` and `conversions`. Group by ad.
2. Compute the three signals per ad: CTR = clicks / impressions, CPA = spend / conversions.
3. Read each ad's status from `list_ads`, and leave paused or archived ads out of the "act today" list.
4. Output one row per ad with: name, 30-day spend, last-7d CTR, 30d CTR, % CTR change, last-7d CPA, 30d CPA, % CPA change, frequency, signal count (0-3), recommendation.

## Recommendations vocabulary

- **Keep**: 0 signals, performance flat or improving.
- **Watch**: 1 signal, frequency under threshold. Re-audit in 7 days.
- **Refresh creative**: 2 signals. Same offer/audience, new hook/visual. Don't pause yet: propose a new ad next to it.
- **Kill**: 3 signals OR spend > 2x target CPA in last 7 days with no conversions. Propose a pause and a budget move; apply them only after the user confirms.

## Pitfalls

- Don't act on frequency alone for retargeting. High frequency on a tight retargeting pool is expected.
- CTR differs by placement. For an ad that runs on several placements, compare CTR within each placement (the `breakdowns` argument of `query_campaign_performance`).
- Don't kill an ad with high frequency and stable CTR/CPA. Saturation, not fatigue, is the diagnosis. Expand audience instead.
- Present the data as a table, sorted by signal count, then by spend, both descending.
