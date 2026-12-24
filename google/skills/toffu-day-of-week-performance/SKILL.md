---
name: toffu-day-of-week-performance
description: "Checks whether some weekdays really perform worse or better in an ad account, week by week, before anyone changes an ad schedule. Use when the user asks \"which days convert best\", \"should I pause ads on weekends\" or asks about dayparting. Don't use for one sudden spike or drop (use toffu-spend-anomaly-detection)."
---

Use the Toffu tools. This skill only reads; it never changes an account.

The Toffu tools come from the Toffu MCP server (`https://mcp.toffu.ai/mcp`) and read the user's live ad accounts. If they are not loaded, ask the user to connect Toffu in Gemini first.

# Day-of-week performance check

A weekday table over 30 days shows 4 or 5 days per weekday. One sale, one tracking gap or one big order is enough to make a weekday look bad. This check asks a stricter question: is the weekday worse in most weeks, with enough conversions to tell? Often the honest answer is "no clear weekday effect", and that answer saves a schedule change that would only cut volume.

The numbers below are starting points, not platform rules: tune them to the account and say so when you use them.

## Steps

1. Call `get_account_context`. Read the connected platforms and accounts, and the conversion event or target the owner wrote down (if none, ask which conversion counts). Check one platform and one account at a time.
2. Pick the window: the last 8 full weeks (56 days, so each weekday appears 8 times). End it 7 days before today when conversions can arrive days after the ad: Google Ads reports a conversion on the date of the click, not the date of the conversion (https://support.google.com/google-ads/answer/9549009), so the latest days look worse than they will be. Do the same for any other platform with a long attribution window. Tell the user which window you used.
3. Call `query_campaign_performance` with `platforms` set to the one platform, `account_ids` (a map such as `{"google_ads": "1234567890"}`), the window, and `time_increment` "1". Each row is one campaign on one day (`date_start`). For Meta, pass the conversion event in `conversion_events` when it is not purchases. For Google, `conversions` sums every action counted in the Conversions column (leads, calls, sign-ups together); when the account is judged on one action, sum only that action from each row's `conversion_actions` (`name`, `conversions`).
4. The tool returns at most 500 daily rows, in date order. When the result has a `note` that says how many rows there are in total, split the window into shorter parts, query each, and join the rows. Never analyse a cut result: the last weeks would be missing.
5. Call `list_campaigns` with the same `platform` and `account_id`. For Google Ads, read `campaign.biddingStrategyType` for each campaign; you need it in step 9.
6. Clean the rows:
   - Remove days of sales and holidays that the user's markets have (Black Friday to Cyber Monday, the days around Christmas, the brand's own sales), or show them apart. Ask the user for the brand's sale dates.
   - Remove campaigns that started, stopped or changed budget a lot inside the window, or check them apart: their partial weeks bias the weekdays.
   - A day with no row for an active campaign is a day with no delivery; count it as zero spend, not as missing data.
   - Dates are in the ad account's time zone. Never mix accounts in different time zones in one weekday table.
   - Never sum spend across currencies.
7. For each weekday, add up spend, clicks, conversions and conversion value across the 8 weeks. Show the share of spend and the share of conversions, and CPA (spend / conversions) or ROAS (conversion value / spend), whichever the account is judged on.
8. Test each weekday week by week. For each week, compare that weekday's conversions per unit of spend (or ROAS) with the same week's figure for the other six days together. A week where the weekday has spend and 0 conversions counts as worse; a week with no spend on the weekday does not count. Call a weekday clearly worse (or better) only when all three hold:
   - it has at least 30 conversions in the window;
   - it is on the same side in at least 7 of the 8 weeks (with 7 weekdays tested, 6 of 8 happens by chance too often);
   - the gap over the whole window is at least 20%.
   Otherwise it is "no clear effect" or "not enough data" (fewer than 30 conversions). Say which.
9. Say what the user can do, by bidding type. The Toffu tools do not edit ad schedules, so give the steps in the platform instead of a proposal.
   - Google Ads, manual CPC or Maximize clicks: an ad schedule bid adjustment on the clearly worse or better days, sized from the gap and no larger than it.
   - Google Ads, Smart Bidding (Target CPA, Target ROAS, Maximize conversions, Maximize conversion value): Google does not use manual bid adjustments such as "+20% on Saturdays" with Smart Bidding, but it does keep to the ad schedule's days and hours (https://support.google.com/google-ads/answer/2732132). So the only lever is to stop ads on a day, which also loses that day's conversions. Suggest it only for a day that loses money in most weeks; otherwise advise leaving the schedule alone.
   - Google Ads, any other bidding strategy: check Google's bid adjustment table on the same page before you suggest an adjustment.
   - Meta Ads: Meta's Marketing API documents ad scheduling only for ad sets with a lifetime budget (https://developers.facebook.com/documentation/ads-commerce/marketing-api/bidding/overview/pacing-and-scheduling). To run on chosen days, the user needs an ad set with a lifetime budget, usually a new one, which starts learning again. Report the finding and the cost of that change; do not invent a setting.
   - Other platforms: tell the user to check that platform's own bidding help before adding a schedule adjustment, and do not state how it treats one.

## Output format

Lead with the answer in one line: "Saturday is clearly worse: CPA 38% above the other days in 7 of 8 weeks" or "No clear weekday effect in the last 8 weeks."

Then a table, one row per weekday: spend share, conversion share, CPA or ROAS, conversions, weeks worse / weeks better (of the weeks counted), verdict (clearly worse, clearly better, no clear effect, not enough data).

Then: the window, the days and campaigns removed and why, the conversion event used, and the action for each bidding type found in the account.

## Pitfalls

- Spend per weekday is not only your choice: Google Ads can spend up to twice the average daily budget on one day and evens it out over the month (https://support.google.com/google-ads/answer/2375423). A weekday with high spend is not by itself a problem; judge it on CPA or ROAS.
- Campaigns with different goals (leads and purchases, brand and prospecting) have different weekday patterns. Judge them apart when the account mixes them.
- Fewer conversions on a weekend can be fewer searches, not worse ads. Compare cost per conversion, not conversion count.
- B2B accounts often show quiet weekends that are real. A quiet day with a normal CPA is not a reason to stop ads on it.
- This is days only. Hours of the day need data by hour, which this check does not read.
