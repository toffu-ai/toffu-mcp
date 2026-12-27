---
name: meta-learning-limited-check
description: "Find the Meta Ads ad sets that are stuck in learning or marked Learning limited, say why for each one (budget, bid or cost control, too many similar ad sets, a rare optimization event, frequent edits), and what would get it out. Use when the user asks about 'Learning limited', the learning phase, unstable Meta results, or whether to combine ad sets."
---

Use the Toffu tools. Never apply a change the user has not confirmed.

The Toffu tools come from the Toffu MCP server (`https://mcp.toffu.ai/mcp`) and read the user's live ad accounts. If they are not loaded, ask the user to connect Toffu on the plugin's page in Claude, then continue.

# Meta learning limited check

Meta says an ad set exits the learning phase "after about 50 results in the week after the ad set's last significant edit", and that it is marked Learning limited "when it is unlikely to receive about 50 optimization events in the week after your last significant edit". During learning, results are "less stable" and the cost per result is usually higher. Sources: "About the learning phase" (https://www.facebook.com/business/help/112167992830700) and "About learning limited" (https://www.facebook.com/business/help/269269737396981).

Meta names the usual causes: "small audience size, low budget, low bid or cost control, high auction overlap, an infrequent optimization event, or other issues such as running too many ads at the same time". This check reads Meta's own status for each ad set and then tests each cause the data can show.

## Steps

1. Call `get_account_context`. Read the connected Meta accounts and any target the owner wrote down. Check one ad account at a time.
2. Call `list_ad_sets` with `platform` "meta_ads", the `account_id` (for example "act_1234567890"), and `filters` `{"effective_status": ["ACTIVE"], "fields": "id,name,campaign_id,effective_status,optimization_goal,promoted_object,learning_stage_info,daily_budget,lifetime_budget,bid_strategy"}`. Read budget amounts as the tool's note on currency units says. Leave out rows where the tool's `schedule_ended` column is True: they are past their end date and no longer deliver.
3. Read `learning_stage_info` on each ad set. Meta's Marketing API reference (https://developers.facebook.com/docs/marketing-api/reference/ad-campaign-learning-stage-info/) gives its fields:
   - `status`: `LEARNING` (still learning), `SUCCESS` (exited the learning phase), `FAIL` (not getting enough results to exit; Ads Manager shows Learning limited).
   - `conversions`: results since the last significant edit while learning; it returns 0 once the ad set has exited.
   - `last_sig_edit_ts`: Unix time of the last significant edit.
   Meta returns this only for active ad sets; ad sets with Dynamic Creative do not return it, and not every ad account is eligible. List those ad sets as "no status from Meta" and judge them only on step 5's weekly results.
4. Call `list_campaigns` with `platform` "meta_ads", the `account_id`, and `filters` `{"fields": "id,name,objective,daily_budget,lifetime_budget,bid_strategy"}`. An ad set with no budget of its own takes the campaign's budget (Advantage+ campaign budget); use the campaign's budget and bid strategy for it.
5. Get each ad set's results for the last 7 full days: call `query_campaign_performance` with `platforms` `["meta_ads"]`, `account_ids` `{"meta_ads": "<account id>"}`, `level` "adset", `end_date` yesterday and `start_date` 6 days before it. Count the ad set's own optimization event: match `optimization_goal` and `promoted_object` (for example `custom_event_type` "PURCHASE" or "LEAD") to an action type in the row's `conversions_by_action`, and pass it in `conversion_events` on a second call. `conversions_by_action` leaves out clicks and engagement, so pass those events directly: `["link_click"]` for `LINK_CLICKS`, `["landing_page_view"]` for `LANDING_PAGE_VIEWS`. For goals with no action type in the row (reach, impressions, ThruPlay), judge the ad set on Meta's status alone. When you cannot match the event with certainty, ask the user which action type the ad set optimizes for. Cost per result = spend / results.
6. For each ad set with status `FAIL`, or `LEARNING` for more than 7 days since `last_sig_edit_ts`, or no status and fewer than 50 results in the 7 days, test the causes in this order and report every one that holds:
   - **Budget too low.** The budget needed for about 50 results a week is 50 x cost per result for the week, or about 7 x cost per result each day. Compare it with the ad set's daily budget (or its campaign's, or a lifetime budget divided by its days). If the 7 days had fewer than 5 results, the cost per result is too uncertain: say so and give a range, not one number.
   - **Bid or cost control too tight.** `bid_strategy` is `LOWEST_COST_WITH_BID_CAP`, `COST_CAP` or `LOWEST_COST_WITH_MIN_ROAS`, and the ad set spent well under its daily budget. Meta's Ads Manager shows a tooltip on the Learning limited status when this is the cause; ask the user to hover on it.
   - **Too many similar ad sets.** Two or more active ad sets in the same account with the same `optimization_goal` and the same `promoted_object` each have fewer than 50 results a week, and together they have about 50 or more. Meta ("About the learning phase"): "When you combine similar ad sets, you also combine learnings." Its guide to combining is "Combine ad sets and campaigns in Meta Ads Manager to reduce audience fragmentation" (https://www.facebook.com/business/help/2419480091640105). Flag them as a group to combine only when their audiences serve the same purpose (both prospecting, or both retargeting); ask the user when the names do not make that clear.
   - **The event is too rare.** Even at a realistic budget the account gets far fewer than 50 of this event a week (for example 8 purchases a week across all ad sets). Meta's example of a fix: "move from purchases to add to cart". Say what the more frequent event would be and that the ad set would then be judged on that event.
   - **Edited too often.** `last_sig_edit_ts` is within the last 7 days on an ad set that is not new. Meta lists as significant: "Any change to targeting", "Any change to ad creative", "Any change to optimization event", "A new ad added to your ad set", "An ad set paused for 7 days or longer", and the bid strategy; a budget, bid or ROAS goal change may or may not be, "depending on the magnitude of the change". Source: "About significant edits and the learning phase for Meta ads" (https://www.facebook.com/business/help/316478108955072). Ask the user what changed and when.
   - **Audience too small, or auction overlap.** The tools do not return audience size or overlap. When none of the causes above holds, ask the user to check the audience size estimate in the ad set and Meta's delivery diagnostics in Ads Manager.
7. Recommend the smallest change that fixes the cause, and say what it costs:
   - Combining ad sets or changing the optimization event is a significant edit, so the combined or changed ad set starts learning again. The user does it in Ads Manager; do not stage it.
   - A budget raise: `propose_update_ad_set` (or `propose_update_campaign` for a campaign budget) with `fields` `{"daily_budget_amount": <amount>}`, in major units of the account currency (100 means 100 of that currency). `list_ad_sets` returns `daily_budget` in minor units: convert it as the tool's note says before you compare or write, or the proposal sets a budget 100 times too high. A large budget change may restart learning, so prefer one step to the needed level over several small ones. Show the preview and call `apply_change` only after the user confirms.
   - When the cost per result is above the owner's target and the ad set is not in learning, do not recommend a budget raise: more budget buys more of the same results. Say that it needs a cheaper event or a merge, or should stop. When the ad set is `LEARNING` or `FAIL`, say that Meta expects a higher cost per result during learning, and give the budget raise with that risk next to the merge and event options.
   - Learning limited is not a penalty, and Meta says the learning phase is necessary: do not recommend avoiding it by never launching tests.

## Output format

Lead with one line: "3 of 11 active ad sets are Learning limited; 2 of them are one audience split in two" or "No ad set is Learning limited; 1 is still learning 9 days after an edit."

Then one table: ad set, campaign, Meta status, results since the last significant edit, results in the last 7 days, cost per result, daily budget, budget needed for about 50 a week, cause, fix.

Then: the 7-day window, the event counted for each ad set, the ad sets with no status from Meta, and for each fix whether it restarts learning.

## Pitfalls

- `conversions` in `learning_stage_info` counts results since the last significant edit, not in the last 7 days, and is 0 after an ad set exits. Do not compare it with the 7-day results column.
- Results the platform counts can arrive days after the click. The last day or two may still grow; a borderline ad set (40 to 50 a week) is not a case to act on.
- Shops ads follow a different rule: Meta says they need at least 17 purchases on the website and 5 through Meta. Do not apply the 50 rule to them.
- Never sum spend across currencies, or results across different optimization events.
- An ad set in `LEARNING` that is under 7 days from its last significant edit is not a problem yet. Report it and check again later.
