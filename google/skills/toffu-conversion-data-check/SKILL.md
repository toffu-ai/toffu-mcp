---
name: toffu-conversion-data-check
description: "Checks that the ad platforms' conversion numbers can be trusted: compares them with the store's orders (which the user supplies when Toffu cannot read the store) and finds value-per-conversion jumps, conversions that stop while clicks go on, and recent days still filling in. Use when the user asks \"are my conversion numbers right\", \"can I trust this ROAS\" or \"why did conversions stop\". Don't use for choosing an attribution model (use toffu-attribution-modeling)."
---

Use the Toffu tools. This skill only reads; it never changes an account.

The Toffu tools come from the Toffu MCP server (`https://mcp.toffu.ai/mcp`) and read the user's live ad accounts. If they are not loaded, ask the user to connect Toffu in Gemini first.

1. Call `get_account_context`. If a platform has several accounts, ask which one, and pass it to `query_campaign_performance` as `account_ids`, a map such as `{"google_ads": "1234567890"}`.
2. Ad data: `query_campaign_performance` with `time_increment` "1" (daily rows). Each row has `platform`, `campaign_name`, `spend`, `currency`, `clicks`, `conversions`, `conversion_value` and `date_start`. Google rows add `conversion_actions` (`name`, `conversions`, `all_conversions` per action); Meta rows add `conversions_by_action`. A daily answer holds at most 500 rows: when its `notes` say rows were cut, query one platform at a time or split the dates, because the cut drops the most recent days.
3. Store data: if `list_entities` is among your Toffu tools, call it with the store's platform (for example `shopify`, `woocommerce`, `magento`) and no `entity_type` to see what it offers. A `sales_summary` entity returns one total for its `since`..`until` dates, so call it once per day (filters `{"since": "<day>", "until": "<day>"}`), or list `order` entities for the window and count them by day. Store orders include sales that no ad brought (organic, direct, email). If `list_entities` is not among your tools, or no store is connected, ask the user for daily orders and revenue, or skip check 2 and say that you skipped it.

What the tools do not give: which order a platform credited, or when a conversion action was changed (a tag's change time is readable only through `api_request` on a connected Google Tag Manager, when that tool is among your Toffu tools). Say "from <date> the numbers changed", never who changed what or why.

# Conversion data check

Run this before you rank campaigns by ROAS or CPA. A review built on a broken conversion number ranks the wrong campaign first. The thresholds below are starting points, not platform rules: tune them to the account and say so when you use them.

## Window

Read the last 42 days, daily. Treat the most recent days as still filling in: platforms add conversions after the click, so the last few days look low in every account. Ask the user how long their conversions usually take, or use 3 days as a starting point, and leave those days out of checks 1, 3 and 4.

## Checks

**1. Value per conversion jumps.** For each campaign, compute `conversion_value / conversions` per day. Compare the median of the last 7 complete days with the median of the 14 days before them. A change above 1.5x or below 0.67x while `conversions` stay within 20% is a value problem, not growth: a doubled value, a currency change, or a tax or shipping change. Compare with the store's average order value from step 3. Find the first day the value moved and report it.

**2. Platforms claim more than the store sold.** For each day, add the platforms' purchase conversions and compare the sum with the store's orders for the same day. Count purchases only: for Google, add only the purchase actions in `conversion_actions`, because `conversions` also counts leads, calls and sign-ups; for Meta, the default `conversions` are purchases. Report the ratio for the whole window and by week. The store's orders include sales no ad brought, so a ratio below 1 does not prove the counts are right; a ratio above 1 means the platforms claim more orders than the store had in total. Each platform credits the same order by its own rules, so the platforms' ROAS figures cannot be added together. Report MER next to them: all store revenue divided by all ad spend, in one currency. If the ratio moves sharply from one week to the next, report the day it moved.

**3. Conversions stop while clicks continue.** Flag a campaign with 0 conversions on 2 or more complete days in a row when its clicks on those days are within 30% of its 14-day median and it converted on most of those 14 days. This points to tracking, a landing page or a checkout fault. Compare with the store's orders for those days (step 3): orders that continue mean tracking; orders that stop mean the site. Ask the user only if no store is connected.

**4. A new or changed conversion action.** In Google rows, compare `conversion_actions` across the window. Report an action that starts counting in the middle of the window, or one whose `conversions` jump while clicks do not. A second action that counts the same purchase doubles `conversions` from the day it starts when both are primary (counted in `conversions`); a secondary duplicate shows only in `all_conversions`.

**5. Currencies.** Never add `spend` or `conversion_value` across currencies. Use `totals_by_currency`, or ask the user for an exchange rate and state it.

## Output

Lead with one line: "Conversion data: <trusted / check before using>. <N> issues."

Then one bullet per issue, largest money at stake first: the campaign, the dates, the numbers that show it, and the one check the user should do (for example "compare 26 Nov to 6 Dec orders in the store with Shopping's 91 conversions"). Then MER next to the platforms' own ROAS figures. If the account's total ROAS changed in the window, say how much of the change comes from the issues above and how much from spend moving between campaigns (for example to brand), and give the change without them.

If nothing is wrong, say "Conversion data looks consistent" and give the ratio from check 2.

## Pitfalls

- Do not report the last days' low conversions as a drop. They are still filling in.
- Do not call the gap in check 2 a fault on its own. Report its size and how it changes.
- A value jump that matches a store price change or a sale is real. Ask about a sale before you call it a fault.
- Report what the numbers show. Leave the fix to the user and their tracking setup.
