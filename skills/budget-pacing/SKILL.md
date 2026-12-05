---
name: budget-pacing
description: Check month-to-date budget pacing per campaign and client with Toffu and stage budget changes for approval. Use when asked about pacing, over- or underspend, or whether a client will hit the monthly budget.
---

# Budget pacing

1. Call `get_account_context` for the monthly budgets and targets. When no monthly budget is stored, ask the user for it. Never assume one.
2. Call `query_campaign_performance` from the 1st of the month to yesterday with `time_increment: "1"` (daily).
3. For each campaign and in total compute:
   - Spend to date and the share of the monthly budget.
   - Expected share = days elapsed / days in month.
   - Projected month spend = average daily spend of the last 7 days x remaining days + spend to date.
   - Status: on pace (within 10%), overpacing, or underpacing.
4. Show a table sorted by the largest gap in money, with the daily budget that brings each campaign to its target.
5. When the user wants the fix, stage it with `propose_change` (`set.daily_budget` in major currency units) and follow the `safe-bulk-edit` skill. Never call `apply_change` before the user confirms the preview.
