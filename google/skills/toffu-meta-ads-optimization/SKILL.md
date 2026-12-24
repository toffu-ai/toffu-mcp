---
name: toffu-meta-ads-optimization
description: "Guides Meta Ads improvements: creative testing, audiences, budget optimization and placements. Use when the user asks \"how do I test creatives\", \"how should I structure my Meta campaigns\" or \"why did my Meta results change\". Don't use for ad sets that are Learning limited (use toffu-meta-learning-limited-check) or for tired ads (use toffu-meta-ads-creative-fatigue)."
---

Use the Toffu tools. Never apply a change the user has not confirmed.

The Toffu tools come from the Toffu MCP server (`https://mcp.toffu.ai/mcp`) and read the user's live ad accounts. If they are not loaded, ask the user to connect Toffu in Gemini first.

1. Call `get_account_context`. If a platform has several accounts, ask which one. Pass them to `query_campaign_performance` as `account_ids`, a map such as `{"google_ads": "1234567890"}`, and to the other tools as `platform` and `account_id`.
2. Read data with `query_campaign_performance` (daily rows: `time_increment` "1"), `list_campaigns`, `list_ad_sets` and `list_ads`.
3. To change something, call `propose_update_campaign`, `propose_update_ad_set` or `propose_update_ad`, and show the preview. Call `apply_change` only after the user confirms that change.

# Meta Ads Optimization Framework

The numbers below are starting points, not platform rules: tune them to the account and say so when you use them.

## Creative Testing Methodology
- **Dynamic creative**: give Meta several headlines, images or videos and primary texts (Meta allows up to 5 headlines, 5 texts and 10 images or videos); it tests the combinations.
- **Manual A/B testing**: isolate one variable (image, headline, CTA). Run with equal budget splits.
- Test creative concepts (humor vs authority vs UGC) before optimizing copy within a concept.
- Set a stop rule before the test starts (a common rule of thumb: stop an ad at 2x the target CPA). Don't let losers drain budget.

## Audience Segmentation
- **Broad targeting**: let Meta's algorithm find converters. Works best once an ad set gets about 50 optimization events a week, the number Meta gives for leaving the learning phase.
- **Lookalike audiences**: 1% for precision, 3-5% for scale. Source from purchasers, not just site visitors.
- **Retargeting**: segment by recency (1-3 days, 4-14 days, 15-30 days). Increase urgency as recency fades.
- Avoid audience overlap between ad sets, so they do not bid against each other.

## Campaign Budget Optimization (CBO)
- CBO distributes budget to top-performing ad sets automatically.
- Set minimum spend limits on ad sets you want to protect from getting zero spend.
- CBO works best with 3-5 ad sets of similar audience size.

## Ad Fatigue Detection
- Monitor **frequency** and **CTR trend**. CTR dropping while frequency rises = fatigue.
- Refresh creative every 2-4 weeks for retargeting, every 4-8 weeks for prospecting.
- Rotate creative formats: static -> carousel -> video -> UGC. Don't just swap colors.

## Placement Optimization
- Start with **Advantage+ placements** (all placements). Let Meta optimize.
- Review placement breakdown after 500+ impressions per placement.
- Create placement-specific assets: 9:16 for Stories/Reels, 1:1 for Feed, 16:9 for in-stream.

## Conversion API (CAPI)
- Since iOS 14.5 the pixel alone misses many conversions; add server-side events through the Conversions API.
- Implement via partner integration (Shopify, GTM server-side) or direct API.
- Deduplicate events between pixel and CAPI using event_id parameter.
- Monitor Event Match Quality score — aim for "Good" or above.

## Attribution Windows
- Default: 7-day click, 1-day view. Suitable for most e-commerce.
- Meta's longest click window is 7 days; for long B2B cycles, read later conversions in your CRM or analytics.
- Compare attribution windows to understand the true conversion lag of your funnel.
