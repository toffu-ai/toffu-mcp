---
name: weekly-client-report
description: Build a weekly client performance report with Toffu across all connected ad platforms (spend, conversions, CPA, ROAS, week over week). Use when asked for a weekly report, client update or performance summary.
---

# Weekly client report

1. Call `get_account_context`. Use the owner's conversion events, targets and currency. Never invent a target.
2. Call `query_campaign_performance` for the last full week (Monday to Sunday) and for the week before. Omit `platforms` to include every connected platform. On an agency workspace, pass `account_ids` to scope to one client.
3. For Meta, call `creative_report` for the same week to name the top 3 creatives by spend and their CPA or ROAS.
4. Compute per platform and in total: spend, conversions, cost per conversion, ROAS where revenue exists, and the change against the week before.
5. Write the report:
   - Three lines at the top: total spend, total conversions, cost per conversion, each with the change in percent.
   - One table per platform.
   - Top 3 and bottom 3 campaigns by cost per conversion, with spend.
   - Up to 3 recommended next actions, each with the number behind it.
6. Show a zero as `0` and missing data as `n/a`. Never mix the two.
7. When the user wants it in their inbox every week, call `set_report_email` with the address they type. Never guess the address.

For a branded HTML or PDF report, use `send_message` with the period and client; poll `get_task_result` while it returns `status: working`.
