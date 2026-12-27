---
name: year-in-review
description: "Build a year-over-year review of ad performance with Toffu: this year against last year by month and platform, the Black Friday to Cyber Monday weekend on matched days, the campaigns that moved the result, and the checks that show whether the two years can be compared at all. Use when the user asks for a year-end review, an annual client review, a year-over-year comparison, or input for next year's plan."
---

Use the Toffu tools. This skill only reads; it never changes an account.

The Toffu tools come from the Toffu MCP server (`https://mcp.toffu.ai/mcp`) and read the user's live ad accounts. If they are not loaded, ask the user to connect Toffu on the plugin's page in Claude, then continue.

# Year in review

A year-over-year number is only worth showing when both years were counted the same way. Most of this skill is the comparability checks: run them before you write any "up 20%" line, and put what they found at the top of the review.

## The window

- This year: 1 January to the last day that ended at least 3 days ago.
- Last year: the same calendar dates one year earlier. Compare a part year only with the same part of last year, never with last year's full total.
- Conversion lag. Platforms credit a conversion to the day of the click or view, and keep adding them for as long as the conversion window lasts (often 30 days or more on Google). Last year's dates are complete; this year's recent weeks are still filling in. Ask the user how long their conversions take. Mark every month, and the peak weekend, that ended inside that window as provisional: its conversions and cost per conversion will still improve, so do not report its change as final.

## Read the data

1. `get_account_context`. Read the connected platforms and accounts, and the targets and conversion events the account owner wrote down (if none, ask the user). If a platform has several accounts, ask which ones the review covers. `account_ids` takes one account per platform (a map such as `{"google_ads": "1234567890"}`): for several accounts, read and report each one on its own.
2. Monthly rows. `query_campaign_performance` has no monthly step (`time_increment` is "all_days", "1" or "7"), so call it once per calendar month of each year, with `time_increment` "all_days", one platform per call (`platforms` with one entry), and the same `account_ids` and `conversion_events` in every call. One row per campaign with delivery: `platform`, `campaign_id`, `campaign_name`, `spend`, `currency`, `impressions`, `clicks`, `conversions`, `conversion_value`; Google rows add `conversion_actions`, Meta rows add `conversions_by_action`. Keep `totals_by_currency`, `computed_from`, `failures` and `note` from each answer.
   - `totals_by_currency` adds up every row of the call, also when rows are cut, across all platforms in it. With one platform per call, it is that platform's monthly total.
   - An answer holds at most 200 rows, sorted by spend; the `note` says when rows were cut. The cut rows are the smallest campaigns.
   - A platform that does not answer in time appears in `failures` with "query a shorter date range": call that month again in two halves.
   - For Meta, `conversions` counts purchases unless you pass `conversion_events`. When the account's goal is leads or another event, pick the events from the first answer's `conversions_by_action` and pass the same list for both years. Never list overlapping variants of one event (for example `omni_purchase` and `purchase`).
3. Peak weekend. `query_campaign_performance` with `time_increment` "1" (daily rows with `date_start`), one platform at a time, from 7 days before Black Friday to 7 days after Cyber Monday, in each year (2025: 21 November to 8 December; 2026: 20 November to 7 December). A daily answer holds at most 500 rows; when its `note` says rows were cut, split the dates.

Performance rows hold only campaigns with delivery in the window. A month in which a campaign did not deliver has no row for it.

## Comparability checks

Run all of them. Each one that fails changes what you may show: say which numbers it affects.

**1. Google campaigns removed.** Google rows leave out every campaign whose status is now `REMOVED`, also for the dates when it ran, in both years. Ask the user for the account total of each window from the Google Ads interface (the Campaigns page with the status filter set to All, which shows removed campaigns too, or its "Total: Account" row) and give the gap for each year. Without it, label every Google year-over-year line "excludes removed campaigns".

**2. Google conversion actions.** `conversions` counts only the actions counted in the Conversions column for that campaign: primary actions in the campaign's goals (https://support.google.com/google-ads/answer/10995103, https://support.google.com/google-ads/answer/11461796). `conversion_actions` lists each action with its `id`, `name`, `conversions` and `all_conversions`; it lists only actions with at least one conversion of any kind. Sum each action over all campaigns, match the actions of the two years by `id` (a renamed action keeps its id), and compare:
- An action with conversions of any kind in one year only was added or removed.
- An action that has `conversions` in one year but only `all_conversions` in the other changed how it is counted: switched between primary and secondary, or taken in or out of the campaigns' goals.
In either case the reported `conversions` are not comparable. Recount both years with `conversions` from only the actions counted in both years, or with `all_conversions` for an action whose counting changed. Show that count next to the reported one and say which field you used.
When a month's `computed_from` note says "conversion_actions unavailable", check 2 did not run for that month: say so, and do not read its actions as removed.

**3. Meta conversion events.** Compare the keys of `conversions_by_action` between the years. An event that appears in one year only (a new custom conversion, a pixel event added or stopped) means the counts differ by tracking, not by results. Compare only the events you count (the ones chosen in step 2, or one purchase variant for the default). When one of them is missing in one year, read both years again with `conversion_events` set to the chosen events present in both years, and say which ones you left out.

**4. Other platforms.** For LinkedIn, Microsoft and the other platforms the data has no per-action split. Ask the user whether their conversion tracking changed between the years; until they answer, label those lines "conversion tracking not checked".

**5. Accounts and currency.** Compare the account ids in the `computed_from` notes ("on account <id>" for Google, "on act_<id>" for Meta), and the currencies in `totals_by_currency`, between the years. A platform or account that runs in one year only is a change in the mix: show it on its own line, not inside a growth figure. Never add spend or conversion value across currencies; ask the user for an exchange rate and state it.

**6. Missing data.** A month is incomplete when it has a `failures` entry you could not fill, or when its `computed_from` note says "failed:" for an account or that other accounts "need account_ids". Leave that month out of both years for that platform, and say so.

If the user knows of other changes between the years (a new attribution setting, a site or checkout change, a tracking outage), add them to the list. You cannot read those from the data.

## Compute

Per platform and per year, over the months both years have: spend, conversions, cost per conversion (`spend / conversions`) and, where `conversion_value` exists, ROAS (`conversion_value / spend`). Then the change: `(this year - last year) / last year`. A change against a base of 0 is "new", not a percentage.

- **Months.** One row per month: spend and cost per conversion (or ROAS) in each year. Name the months where the cost per conversion moved most, and check them against the platform's spend that month: a high cost on little spend is not a finding. Black Friday and Cyber Monday move between November and December (Cyber Monday was 1 December in 2025 and is 30 November in 2026), so compare November and December as one period, and say so.
- **Peak weekend.** Match days by role, not by date: Black Friday is the day after the fourth Thursday of November and Cyber Monday the Monday after it (2025: 28 November and 1 December; 2026: 27 and 30 November). Compare Friday to Monday in total, and the 7 days before and the 7 days after it.
- **Campaigns that moved the result.** Join the years on `platform` and `campaign_id` first, then join what is left on `platform` and `campaign_name` (a rebuilt campaign has a new id; a renamed one keeps its id). When two campaigns on one platform share a name, say so and do not join them. List the campaigns with the largest change in spend and the largest change in conversions, with both years' numbers. A campaign in one year only is "started" or "stopped", with its total.
- **Platform mix.** Each platform's share of spend in each year, next to its cost per conversion. ROAS is never added across platforms: each platform counts the same order by its own rules.

## What the tools cannot see

Say this in the review: search terms, keywords, Quality Score, impression share, audiences, landing pages, and Google ad groups' and ads' own numbers. Google rows are campaign rows only. Orders or revenue outside the ad platforms are not in the data: platform conversions are the platforms' own count, not the store's (the `conversion-data-check` skill compares them).

## Output

1. One line: "<this year's window> against the same dates of <last year>: spend <change>, conversions <change>, cost per conversion <change>", per platform and currency, or "not comparable" with the reason.
2. The comparability checks: one line each, passed or what failed and which numbers it affects.
3. The month table, the peak weekend, the campaigns that moved the result, and the platform mix. Mark provisional months.
4. For next year: at most three plain observations the numbers support (in the form "<platform>'s cost per conversion in <month> was <x>% under its yearly average in both years"). They are inputs for a plan, not changes; for where to move budget, use the `budget-allocation` skill.

Every number names its months, its platform and the tool call it came from.

## Pitfalls

- Do not compare a part year with last year's full year.
- Do not call a conversion change real until the conversion check for that platform (2, 3 or 4) passed.
- Do not report a provisional month's change as final.
- Do not read a month with little spend as a trend.
- Do not count a rebuilt or renamed campaign as one that stopped and one that started.
- Do not apply or propose any change from this review.
