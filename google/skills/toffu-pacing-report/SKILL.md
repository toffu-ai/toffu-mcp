---
name: toffu-pacing-report
description: "Reports month-to-date budget pacing across all connected ad platforms: projects month-end spend for each account against the monthly budget and lists the moves to make this week. Use when the user asks \"how are we pacing\", \"are we on budget\" or \"what will we spend by month end\". Don't use for moving budget between channels by return (use toffu-budget-allocation)."
---

Use the Toffu tools. Never apply a change the user has not confirmed.

The Toffu tools come from the Toffu MCP server (`https://mcp.toffu.ai/mcp`) and read the user's live ad accounts. If they are not loaded, ask the user to connect Toffu in Gemini first.

1. Call `get_account_context`. If a platform has several accounts, ask which one. Pass them to `query_campaign_performance` as `account_ids`, a map such as `{"google_ads": "1234567890"}`, and to the other tools as `platform` and `account_id`.
2. Read data with `query_campaign_performance` (daily rows: `time_increment` "1"), `list_campaigns`, `list_ad_sets` and `list_ads`.
3. To change something, call `propose_update_campaign`, `propose_update_ad_set` or `propose_update_ad`, and show the preview. Call `apply_change` only after the user confirms that change.

There is no budgets sheet here: ask the user for the monthly budget per account or platform, once.

# Mid-Month Pacing Report

The numbers below are starting points, not platform rules: tune them to the account and say so when you use them.

Use when the user asks "how are we pacing", "are we on budget", "month-to-date pacing", "will we hit budget", or wants a report to send a client mid-month.

## Inputs

- The monthly budget per account or per channel (the user supplies it; if missing, ask once).
- Today's date and the month-to-date (MTD) actual spend per account or channel.
- The number of days elapsed and the number of days remaining in the month.

## The math (no surprises)

`mtd_spend` and `days_elapsed` cover the 1st through yesterday. Today is a partial day, so it counts as a day left. Take `mtd_spend` from the result's totals, not by adding rows.

- `expected_pace = (days_elapsed / days_in_month) * monthly_budget`
- `pacing_delta_pct = (mtd_spend - expected_pace) / expected_pace`
- `projected_eom = mtd_spend * (days_in_month / days_elapsed)`
- `projected_vs_budget_pct = (projected_eom - monthly_budget) / monthly_budget`

Then check the projection against recent spend, because the month's average hides a campaign that started or stopped mid-month. Read the last 7 complete days in their own daily query, also when they reach into last month. Those rows feed only the averages below, never `mtd_spend`. If the result says rows were cut, narrow the query by platform and read again. If a platform has no daily rows, use its linear projection and say so.

- First set aside any campaign that started or stopped inside those 7 days, so it is not counted twice.
- `recent_weekday` = the other campaigns' average daily spend on the 5 weekdays. `recent_weekend` = the same for the Saturday and Sunday.
- `recent_eom = mtd_spend + recent_weekday * weekdays_left + recent_weekend * weekend_days_left`
- For a campaign that started, add its own daily average for the days left, from the days it ran. If it has run on weekdays only or weekends only, use that average for both and say so. A campaign that stopped adds nothing.
- Report `projected_eom` and `recent_eom` as a range. When they differ by more than 5%, say what changed and name the campaign. On the 1st of the month there is no `projected_eom` or `pacing_delta_pct`: report `recent_eom` only and compare it with the budget.

Write the dates next to every pace figure: "$1,353 per weekday (14-18 Dec)". Never call the average of one or two days "last week's pace".

## Classification

- **On track**: |pacing_delta_pct| <= 5%. No action, unless `recent_eom` is more than 5% away from the budget: then report it as heading over or under, with the recent projection.
- **Underpacing**: pacing_delta_pct < -10%. Budget will be left on the table. Recommend: raise budgets, expand audiences, or unpause held inventory.
- **Overpacing**: pacing_delta_pct > 10%. Will overspend without intervention. Recommend: reduce daily caps, pause lowest-ROAS campaigns, or move budget to under-pacing accounts.
- **Severe**: |pacing_delta_pct| > 25%. Lead with this.

Round all percentages to whole numbers in the output. The CMO does not need 3 decimal places.

## Output format

One executive line: "X of N accounts pacing on target. $A overspend / $B underspend projected at month-end." Give each as a range when the two projections differ.

Then a table — Account/Channel | Monthly budget | MTD spend | Days elapsed/total | Expected pace | Pacing delta | Projected EOM (linear to recent) | Action. Sort by absolute pacing delta descending.

End with a 3-line "what to do this week" section listing concrete moves (raise X budget by $Y, pause campaign Z).

## Pitfalls

- Calendar months have different lengths. Always use the actual `days_in_month` for the month being reported, not 30.
- A campaign launched on the 10th has different "expected pace" than one running since the 1st. If launch dates differ from month-start, count the days from the first date with spend in the daily rows instead of `days_elapsed`. Note this on the row.
- Weekend tapering: most accounts spend less on Sat-Sun. A simple linear pace will read "underpacing" Friday morning and "overpacing" Monday morning. Call `projected_eom` "linear". `recent_eom` counts weekdays and weekends apart, but neither one knows about holidays or sales: say so when one falls in the days left.
- If the budget is "as much as profitable" rather than a fixed cap, pacing is the wrong report — use ROAS-vs-target instead.
- Currency: convert MTD spend to the budget's currency, not the other way around. Otherwise the budget moves between reports.
