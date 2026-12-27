---
name: google-bid-target-check
description: "Check each Google Ads campaign's Smart Bidding target (Target CPA, Target ROAS, or a target on Maximize conversions or Maximize conversion value) against what the campaign achieved and against the owner's own goal. Flags targets so tight the campaign leaves budget unspent, targets far looser than the goal, and campaigns with too few conversions to judge, and stages the smallest target step. Use when the user asks whether a tCPA or tROAS is set right, why a Smart Bidding campaign underspends, or what target to set."
---

Use the Toffu tools. Never apply a change the user has not confirmed.

The Toffu tools come from the Toffu MCP server (`https://mcp.toffu.ai/mcp`) and read the user's live ad accounts. If they are not loaded, ask the user to connect Toffu on the plugin's page in Claude, then continue.

# Google bid target check

Google on Target CPA: "Overall, Google Ads will try to keep your cost per conversion equal to the target CPA you set." The target also sets volume: "Setting a target that’s too low, for example, may cause you to forgo clicks that could result in conversions, resulting in fewer total conversions." Source: "About Target CPA bidding" (https://support.google.com/google-ads/answer/6268632). On Target ROAS: "setting a target that's too high may limit the amount of traffic your ads may get." Source: "About Target ROAS bidding" (https://support.google.com/google-ads/answer/6268637).

## Steps

1. Call `get_account_context`. Read the connected Google Ads accounts and any CPA or ROAS goal the owner wrote down. If there are several accounts, ask which one. Check one account at a time.
2. Call `list_campaigns` with `platform` "google_ads" and the `account_id` (for example "1234567890"). Keep campaigns whose `campaign.status` is ENABLED. Read the target from the column that is present; a missing column means no target is set:
   - `campaign.targetCpa.targetCpaMicros` or `campaign.maximizeConversions.targetCpaMicros`: a CPA target in micros. Divide by 1,000,000 for the account currency.
   - `campaign.targetRoas.targetRoas` or `campaign.maximizeConversionValue.targetRoas`: a ROAS target as a ratio (3.5 = 350%).
   - `campaign.biddingStrategy` present: the campaign is on a portfolio bid strategy. Its target lives on the strategy, so list it as "portfolio, not read".
   - `campaign.biddingStrategyType` MAXIMIZE_CONVERSIONS or MAXIMIZE_CONVERSION_VALUE with no target column: no target to check. Google: these strategies "are designed to spend the full daily budget" (https://support.google.com/google-ads/answer/7381968). List them and skip them.
   `campaignBudget.amountMicros` / 1,000,000 is the daily budget.
   If no row has any target column or `campaign.biddingStrategy` column, and some campaigns have `campaign.biddingStrategyType` TARGET_CPA, TARGET_ROAS, MAXIMIZE_CONVERSIONS or MAXIMIZE_CONVERSION_VALUE, the server may not have returned the targets. Do not skip those campaigns: ask the user for each one's target (or that it has none) and whether it uses a portfolio bid strategy, and say in the output that the targets came from the user.
3. Pick the window. Google: "review your campaign's actual CPA or ROAS over the previous month (excluding the conversion delay period)". Source: "Changes to target based bid strategies" (https://support.google.com/google-ads/answer/17061251). Google: "A conversion cycle is the amount of time it takes for a click to result in a conversion." (https://support.google.com/google-ads/answer/12943036). The tools do not return the conversion delay and Google gives no default length, so ask the user how many days most conversions take after the click. End the window that many days before today and start it 30 days earlier.
4. Call `query_campaign_performance` with `platforms` `["google_ads"]`, `account_ids` `{"google_ads": "<account id>"}`, `start_date` and `end_date` from step 3. For each campaign: achieved CPA = spend / conversions, achieved ROAS = conversion_value / spend, average daily spend = spend / days in the window.
5. Judge each campaign with a target, in this order:
   - **Too few conversions to judge.** Google on Target CPA: "For evaluation, we recommend you measure performance for the last 30 days, including at least 30 conversions." "About Smart Bidding" recommends periods "that have at least 30 conversions, such as a month or longer (50 conversions for Target ROAS)" (https://support.google.com/google-ads/answer/7065882). Below that, say the target cannot be judged yet and recommend no change.
   - **Target too tight.** Average daily spend is clearly below the daily budget, and the achieved CPA is at or under the target CPA (or the achieved ROAS at or above the target ROAS). The target, not the budget, holds the campaign back. Google on Target ROAS: "if you want to increase conversion volume, consider gradually reducing the target ROAS. This allows the bid strategy to enter more auctions and generate more volume."
   - **Target looser than the owner's goal.** The target CPA is far above the owner's CPA goal, or the target ROAS far below the owner's ROAS goal, and the achieved result is also worse than the goal. Without a goal in the context, ask for one; do not invent it.
   - **On target.** The achieved result is close to the target and the campaign spends its budget. Report it; no change.
6. Recommend the smallest change, and never past the owner's goal:
   - Tight target: loosen it by one step (raise the target CPA, or lower the target ROAS) so the campaign can spend more of its budget. Say that the extra volume may come at a higher CPA or lower ROAS.
   - Loose target: tighten it by one step toward the owner's goal (lower the target CPA, or raise the target ROAS). A tighter target may lower volume; say so next to the change.
   - Google gives no step size; say so, and let the user pick the step. Google's own example of moving a target to the achieved result, for a campaign that beats its target: "Your campaign has a Target CPA of $10 USD, but has been achieving a $5 USD CPA. You can lower your target to $5 USD." (https://support.google.com/google-ads/answer/17061251).
7. Stage it with `propose_update_campaign`: `platform` "google_ads", `entity_id` the campaign id, `account_id`, and `fields` `{"target_cpa": <amount in account currency, not micros>}` for a CPA target or `{"target_roas": <ratio>}` for a ROAS target. Never propose a change for a portfolio campaign (`apply_change` refuses it): tell the user to change the target on the strategy in Google Ads. Show the preview and call `apply_change` only after the user confirms.

## Output format

Lead with one line: "2 of 9 Smart Bidding campaigns have a target that holds them back; 1 has too few conversions to judge" or "All 4 targets match what the campaigns achieve."

Then one table: campaign, bid strategy, target, achieved CPA or ROAS, conversions in the window, daily budget, average daily spend, finding, proposed target.

Then: the window and the conversion delay it leaves out, the owner's goal used, the campaigns skipped (no target, portfolio), and when to check again.

## Pitfalls

- Google: "When you change targets, the bidder will react immediately but will need some time to hit the new target (give it 1-2 conversion cycles)." The tools do not return when a target last changed: ask the user, and do not judge a target changed less than that ago.
- Google: "Changes to budgets, targets, creatives, or targeting settings (such as location or audience) never remove your historical data or trigger “Learning” status" ("About bid strategy statuses", https://support.google.com/google-ads/answer/6263057). Do not warn that a target step restarts learning.
- Google: "compare your achieved CPA with the strategy’s average target CPA." The tools return only the current target; if it changed inside the window, say the comparison is approximate.
- Spend under budget has other causes: low search volume, bid limits, a paused stretch. Ask before you blame the target when the achieved CPA is above the target.
- Never sum spend across currencies. Never compare a CPA target with a ROAS goal.
