---
name: account-audit
description: Audit a client's ad accounts with Toffu (wasted spend, tracking health, paused winners, budget limits). Use when asked to audit, health-check or review an ad account or a new client's setup.
---

# Ad account audit

Read only. This skill changes nothing in the ad account.

1. Call `get_account_context` first. Note the owner's conversion events, targets, currency and connected accounts. Use them in every later step.
2. Call `query_campaign_performance` for the last 30 days, then for the 30 days before it. On a multi-account workspace, pass `account_ids` to pick the client.
3. For Meta, call `account_health` (opportunity score, pixel event match quality, catalogs).
4. For Meta creatives, call `creative_report` for the last 30 days.
5. Find, with numbers:
   - Spend with zero conversions (campaign, ad set or ad).
   - Cost per conversion more than 2x the account median.
   - Paused campaigns that had the best cost per conversion.
   - Tracking gaps: low event match quality, missing conversion events, sudden drops to zero.
   - Campaigns limited by budget that convert below target cost.
6. For a question the tools do not answer (search terms, keywords, placements), use `send_message` with a precise question. If it returns `status: working`, poll `get_task_result` every 30 seconds.

## Output

A short table per finding: what, where (campaign name and id), the number, and the action. Put the largest money impact first. Do not apply any change; hand fixes to the `safe-bulk-edit` skill.
