---
name: meta-breakdown-check
description: "Check a Meta Ads placement, age, gender or device breakdown before anyone excludes a slice because its cost per result looks high. Use when the user asks to turn off Audience Network, Reels, Stories or another placement, to drop an age band or a gender, or asks which placements or ages 'perform worst' on Meta."
---

Use the Toffu tools. Never apply a change the user has not confirmed.

The Toffu tools come from the Toffu MCP server (`https://mcp.toffu.ai/mcp`) and read the user's live ad accounts. If they are not loaded, ask the user to connect Toffu on the plugin's page in Claude, then continue.

# Meta breakdown check

A breakdown table in Meta shows each placement, age band or gender with its own cost per result. The slice with the highest average cost looks like waste, and the usual reaction is to exclude it. Often that makes the ad set worse, not better.

The reason: inside an ad set, budget moves between placements and people as the ad set delivers. Each slice gets its cheapest results first, and its later results cost more. A slice that got most of the budget has bought many of those dearer results, so its average cost rises; a slice that got little budget shows only its cheap first results, so its average looks good. The average cost of a slice says little about what the next unit of money would buy there, and excluding the "expensive" slice pushes the budget into slices that are already past their cheap results. Meta's help page on this is titled "About the breakdown effect": https://www.facebook.com/business/help/770303663944673

So this check asks a stricter question than "which slice has the highest CPA": is there a slice that takes real budget, loses money in most weeks with enough conversions to tell, and that a controlled test would justify removing?

The numbers below are starting points, not platform rules: tune them to the account and say so when you use them.

## Steps

1. Call `get_account_context`. Read the connected Meta accounts and the conversion event or target the owner wrote down (if none, ask which conversion counts, and whether there is a break-even CPA or ROAS). Check one account at a time.
2. Pick the window: `end_date` is 3 days before today, because recent days can still gain conversions; `start_date` is `end_date` minus 27 days. That is 28 days, which `time_increment` "7" splits into exactly 4 weeks. If the window holds sale days (Black Friday to Cyber Monday, the brand's own sales), move it so it holds none, or drop the sale week and judge the other 3. Tell the user which window you used.
3. Call `query_campaign_performance` with `platforms` `["meta_ads"]`, `account_ids` (a map such as `{"meta_ads": "act_1234567890"}`), the window, `level` "adset", and one breakdown set at a time:
   - placements: `breakdowns` `["publisher_platform", "platform_position"]`
   - age: `["age"]`; gender: `["gender"]`
   - device: `["impression_device"]`
   Pass the conversion event in `conversion_events` when it is not purchases (pick it from a first call's `conversions_by_action`). Each row is one ad set in one slice.
4. A whole-window result returns at most 200 rows, largest spend first; when its `note` says how many rows there are in total, the smallest rows were cut. For placements, use `["publisher_platform"]` alone instead of the pair. If the result is still cut, tell the user how many rows were cut, judge no ad set from that breakdown, and report it as not checked: its slices would not add up to the ad set's total.
5. Clean the rows:
   - A row with spend and `conversions` null had no conversion of that event in that slice: count it as 0 conversions only when the same ad set reports the event in other slices. When the whole ad set has none, the event is not tracked there; leave the ad set out.
   - Never sum `reach` or `frequency` across rows: they are de-duplicated per row.
   - Never sum spend across currencies, and judge ad sets with different goals (leads, purchases, retargeting, prospecting) apart.
6. Add up each ad set's slices to get its total. For each ad set with at least 30 conversions in the window, and for each slice, compute the share of the ad set's spend, the share of its conversions, and the slice's CPA (spend / conversions) or ROAS (conversion value / spend) against the ad set's own.
7. Flag a slice as a candidate to test only when all of these hold:
   - it takes at least 15% of the ad set's spend (a small slice cannot move the result, and its average is the least reliable);
   - it has at least 10 conversions in the window (fewer is too few to judge a slice);
   - its CPA is at least 50% above the ad set's (or its ROAS at least a third below), and, when the owner set a break-even, its CPA is above the break-even CPA (or its ROAS below the break-even ROAS);
   - it is worse in at least 3 of the 4 weeks: its CPA in that week is above the ad set's CPA in that week (or its ROAS below). Get the weeks by running step 3 once per 7-day week (4 whole-window queries), not with `time_increment` "7": a weekly result is capped at 500 rows in date order, so a cut drops the last weeks. A week where the slice has spend and 0 conversions, or no spend, is not judged: it counts as neither worse nor better, and the slice then needs 3 worse weeks among the ones judged.
   Otherwise report "no case to exclude" or "not enough data".
8. Recommend a test, never a plain exclusion. Excluding a slice changes delivery in the rest of the ad set, so only a split of the same audience shows whether the ad set does better without it:
   - The user copies the ad set in Meta Ads Manager and removes the slice in the copy where the ad set allows it: a placement (the copy needs manual placements), or the youngest or oldest age band (an age range is one span from a minimum to a maximum, so a middle band cannot be cut). Gender and device changes are also edits to the copy. If the campaign type does not allow the edit, say so and stop there.
   - With both ad sets live, `propose_ab_test` can stage a Meta A/B test with the original in one cell and the copy in the other (`cells` with `adset_ids`, a start and end date). Show the preview; call `apply_change` only after the user confirms. A Meta test cannot be deleted once it starts. If `propose_ab_test` is not among your tools, tell the user to set up the A/B test in Ads Manager with the same two ad sets.
   - The copy starts fresh and the original does not, so judge the test only after the copy has delivered for a while, or test two new copies (one with the slice, one without).
   - Judge the test on the whole ad set's CPA or ROAS, not on the slice.
9. Before you suggest an age or gender change, ask the user to check in the ad set's audience settings in Ads Manager whether its age range and gender are hard limits or only suggestions to Meta's targeting. Narrowing a suggestion may not change delivery.

## Output format

Lead with the answer in one line: "No placement to exclude: Reels has the highest CPA but takes 6% of spend" or "One case to test: Audience Network takes 22% of spend at twice the ad set's CPA in 4 of 4 weeks."

Then one table per breakdown, one row per ad set and slice: spend share, conversion share, conversions, CPA or ROAS, the ad set's CPA or ROAS, weeks worse (of the weeks judged), verdict (test, no case, not enough data).

Then: the window, the conversion event, the ad sets left out and why, and the test plan for each candidate.

## Pitfalls

- A slice with a low CPA and a small spend share is not a place to "move budget": its first results were cheap because they were few.
- Age and gender rows can include "unknown". Keep it as its own slice; never fold it into another.
- A breakdown is a description of delivery, not an experiment. Two slices reached different people at different times, so a gap between them is not caused by the slice alone.
- An ad set with fewer than 30 conversions in the window has too few to judge any slice. Say "not enough data" and stop there.
