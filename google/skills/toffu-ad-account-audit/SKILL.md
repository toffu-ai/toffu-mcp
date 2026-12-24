---
name: toffu-ad-account-audit
description: "Audits Google Ads and Meta Ads accounts with Toffu and returns a ranked list of findings, each with the numbers that prove it and the money at stake: spend with no conversions, campaigns far over target, budget-limited winners, disapproved ad text, enabled campaigns that do not deliver and tired Meta ad sets. Use when the user asks to \"audit my ad account\", \"run a health check\", \"what is wrong with my account\" or \"where am I wasting money\". Don't use for spend that changed suddenly (use toffu-spend-anomaly-detection) or for checking the conversion numbers themselves (use toffu-conversion-data-check)."
---

Use the Toffu tools. This skill only reads; it never changes an account.

The Toffu tools come from the Toffu MCP server (`https://mcp.toffu.ai/mcp`) and read the user's live ad accounts. If they are not loaded, ask the user to connect Toffu in Gemini first.

# Ad account audit

Every finding in the audit names the campaign, the dates, the numbers and the tool that returned them. A finding without numbers is not a finding: leave it out. Rank the findings by money at stake, not by how many there are.

If nobody has checked the conversion numbers recently, run the `toffu-conversion-data-check` skill first, or say in the audit that you did not. An audit on a broken conversion count ranks the wrong campaigns first.

The thresholds below are starting points, not platform rules. Tune them to the account and say which ones you changed.

## Read the data

Window: the last 30 days that ended at least 3 days ago. Platforms keep adding conversions for some days after the click, so the most recent days look low in every account; ask the user how long their conversions take, or use 3 days.

1. `get_account_context`. Read the targets (CPA or ROAS), the conversion events and the connected accounts. If a platform has several accounts, ask which one. Pass it as `account_ids` (a map such as `{"google_ads": "1234567890"}`) to `query_campaign_performance`, and as `account_id` to the list tools and `account_health`. If there is no target, use the account's own cost per conversion (or ROAS) for the window as the target, and say so.
2. `query_campaign_performance` for the window with `time_increment` "all_days". One row per campaign with delivery: `platform`, `campaign_id`, `campaign_name`, `spend`, `currency`, `impressions`, `clicks`, `conversions`, `conversion_value`. The answer holds at most 200 rows, sorted by spend. For Meta, `conversions` counts purchases unless you pass `conversion_events`: when the account's goal is leads or another event, pass the events from step 1, or the action names you see in `conversions_by_action`. A row with none of the chosen events returns `conversions` as `null`. If the event appears in any row's `conversions_by_action` on that platform, the account tracks it: treat `null` as 0 on rows with spend. If it appears in no row, the event is not tracked there: skip checks 1, 2 and 7 for that platform and say so.
3. `query_campaign_performance` again with `time_increment` "1" (daily rows with `date_start`), one platform at a time, with the same `conversion_events`. For Meta ad sets that hold their own budget, add `level` "adset". A daily answer holds at most 500 rows; when its `note` says rows were cut, split the dates.
4. Google: `list_campaigns` with `platform` "google_ads". Each row has `campaign.id`, `campaign.status`, `campaign.servingStatus`, `campaign.advertisingChannelType`, `campaign.biddingStrategyType`, `campaignBudget.amountMicros` (the daily budget; divide by 1,000,000) and `campaign.optimizationScore`.
5. Google: `list_ads` with `platform` "google_ads". Each responsive search ad lists its `headlines` and `descriptions`; each of these text assets carries `policySummaryInfo` with its `approvalStatus`.
6. Meta: `query_campaign_performance` with `platforms` `["meta_ads"]`, `level` "adset" and the same `conversion_events`, once for the last 7 complete days and once for the 14 days before them. Meta rows add `adset_id`, `adset_name`, `reach` and `frequency`.
7. Meta: `list_campaigns` and `list_ad_sets` with `platform` "meta_ads" (`id`, `effective_status`, `daily_budget`, `lifetime_budget`, `optimization_goal`). A budget sits on the campaign or on its ad sets. Meta gives budgets in the currency's smallest unit: divide by the currency's offset (100 for USD and EUR; see https://developers.facebook.com/docs/marketing-api/currencies/).
8. Meta: `account_health` with sections `opportunity` and `pixels`. If `account_health` is not among your tools (ChatGPT clients do not get it), skip check 8 and say so.

A list answer is cut at 50,000 characters, with a note that says so. Google lists are account-wide and cannot be narrowed: when you see the note, say which part you did not read. `list_ads` returns at most 1,000 ads in no set order, so check 5 covers only the ads it shows.

Performance rows hold only campaigns and ad sets that delivered. A campaign with no delivery in the window has no row: treat it as 0 impressions.

Never add `spend` or `conversion_value` across currencies. Use `totals_by_currency`, or ask the user for an exchange rate and state it.

## Checks

**1. Spend with no conversions.** A campaign with 0 conversions in the window that spent more than 2x the target CPA. With a ROAS target, use the account's own cost per conversion in place of the target CPA. Money at stake: its spend.

**2. Far over target.** A campaign with at least 1 conversion whose cost per conversion (`spend / conversions`) is above 1.5x the target CPA, and that holds at least 10% of the platform's spend. With a ROAS target: `conversion_value / spend` below 0.67x the target. Money at stake: the spend above what the target would have cost: `spend - conversions x target CPA`, or `spend - conversion_value / target ROAS`.

**3. Budget-limited winners.** A campaign or ad set at or better than the target whose daily spend reached 90% or more of its own daily budget on at least 20 of the 30 days. Match the budget to the level that holds it: Google `campaignBudget.amountMicros` with the campaign's daily rows by `campaign_id`; a Meta campaign budget with campaign daily rows; a Meta ad set budget with ad set daily rows by `adset_id`. A Google budget shared by several campaigns is their total, so a single campaign rarely reaches it: when several campaigns show the same `campaignBudget.resourceName`, add their spend before you compare. Money at stake: none lost; report it as room to grow, with its cost per conversion.

**4. Smart bidding with little data.** A Google campaign whose `biddingStrategyType` is `TARGET_CPA`, `TARGET_ROAS`, `MAXIMIZE_CONVERSIONS` or `MAXIMIZE_CONVERSION_VALUE` and that had fewer than 15 conversions in the window. The strategy then learns from few events; report the count and leave the choice to the user. It adds no money of its own: list it below the ranked findings.

**5. Disapproved or limited ad text.** A headline or description of an enabled ad (`adGroupAd.status` `ENABLED`) in an enabled campaign whose `policySummaryInfo.approvalStatus` is `DISAPPROVED` or `APPROVED_LIMITED`. Name the ad group, the text and the status. A status of `UNKNOWN` or a review still in progress is not a fault. One disapproved asset does not stop the ad, so this check adds no money: list it with the campaign's spend for scale. It covers responsive search ads only, not Performance Max or other ad types. The ad group's own status is not in the data, so an ad in a paused ad group can show here: check the ad group before you act.

**6. Enabled but not delivering.** From step 4, a Google campaign with `campaign.status` `ENABLED` and `campaign.servingStatus` `SUSPENDED` or `NONE`; `ENDED` and `PENDING` mean past its end date or before its start date, so report them as information only. From step 7, a Meta campaign with `effective_status` `ACTIVE` and `schedule_ended` false; `schedule_ended` true means its end date passed, so report it as information only. Then any of these campaigns with no row, or 0 impressions, in the last 7 days of the window. Money at stake: none spent; report what the campaign spent in the 30 days before, if anything.

**7. Tired Meta ad sets.** An ad set with `frequency` of 3 or more in the last 7 days whose cost per conversion rose by 30% or more against the 14 days before. When it had 0 conversions in the last 7 days but converted before, report the spend and the earlier cost per conversion instead of a rise. Money at stake: the last 7 days' spend above the earlier cost per conversion (`spend_7d - conversions_7d x earlier CPA`). For which ads to refresh, use the `toffu-meta-ads-creative-fatigue` skill.

**8. Meta signal.** From `account_health` `pixels`: a pixel whose `events` list is empty sends no Conversions API events; report each event's `match_quality` as Meta gives it. From `opportunity`: list Meta's recommendations with their `opportunity_score_lift`, labelled as Meta's suggestions, below the ranked findings. Do not rank them as faults.

A campaign can fit more than one check. Count its money once in the total: take the largest figure among its findings.

## What the audit does not judge

These are not findings on their own. Do not report them unless the numbers above tie them to money.

- A low Google optimization score. Report the number; it ranks nothing.
- The number of campaigns, ad groups, ads or keywords.
- A high cost per conversion on a campaign with little spend. Rank by money.
- The low conversions of the last days of any window.
- ROAS added across platforms. Each platform counts the same order by its own rules.
- How many headline slots an ad uses (Google allows up to 15 headlines and 4 descriptions: https://support.google.com/google-ads/answer/7684791). An ad with few headlines that converts at target is not a fault.

## What the tools cannot see

Say this in the audit, so nobody reads it as complete: search terms, keywords' performance, Quality Score, impression share, audiences, landing pages, and Google ad groups' and ads' own metrics. Google rows in `query_campaign_performance` are campaign rows only.

## Output

Lead with one line: "Audit: <N> findings, about <amount> at stake over 30 days." The amount counts each campaign once.

Then one bullet per finding, the most money first: the check, the campaign, the dates, the numbers that prove it, the tool that returned them, and the one change the user could confirm (for example "lower the daily budget of Brand Search from 120 to 80", or "pause the ad set Retargeting 30d"). Then the room-to-grow items (check 3), the ad text items (check 5), the low-data bidding items (check 4), Meta's own suggestions (check 8), and the list of what the tools cannot see.

If nothing is wrong, say "No findings above the thresholds" and give each platform's spend, conversions and cost per conversion for the window.

## Pitfalls

- Do not apply any change. Hand the list to the user; a change is made only after the user confirms it.
- Do not call a campaign that spent within its budget "limited". Check 3 needs most days at the budget.
- Do not compare a campaign with the target when the target is in a different currency.
- A paused campaign with no spend in the window is not a finding.
