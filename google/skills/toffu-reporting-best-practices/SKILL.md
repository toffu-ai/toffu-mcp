---
name: toffu-reporting-best-practices
description: "Builds a marketing performance report with a KPI hierarchy, a cadence and an executive summary. Use when the user asks for \"a weekly report\", \"a monthly client report\" or \"how did my campaigns do last month\". Don't use for a year-over-year review (use toffu-year-in-review) or for budget pacing (use toffu-pacing-report)."
---

Use the Toffu tools. Never apply a change the user has not confirmed.

The Toffu tools come from the Toffu MCP server (`https://mcp.toffu.ai/mcp`) and read the user's live ad accounts. If they are not loaded, ask the user to connect Toffu in Gemini first.

1. Call `get_account_context`. If a platform has several accounts, ask which one. Pass them to `query_campaign_performance` as `account_ids`, a map such as `{"google_ads": "1234567890"}`, and to the other tools as `platform` and `account_id`.
2. Read data with `query_campaign_performance` (daily rows: `time_increment` "1"), `list_campaigns`, `list_ad_sets` and `list_ads`.
3. To change something, call `propose_update_campaign`, `propose_update_ad_set` or `propose_update_ad`, and show the preview. Call `apply_change` only after the user confirms that change.

Give the report in the chat, with tables. There is no dashboard or file output here.

# Marketing Reporting

The numbers below are starting points, not platform rules: tune them to the account and say so when you use them.

## KPI Hierarchy
Structure metrics in three tiers:
- **North Star Metric**: the single metric most correlated with business success (e.g., MRR, revenue, activated users).
- **Primary KPIs** (3-5): directly influence the north star. Examples: CAC, ROAS, conversion rate, LTV.
- **Secondary KPIs** (5-10): operational metrics that influence primaries. Examples: CTR, CPC, email open rate, bounce rate.

Report top-down: north star first, then drill into primaries and secondaries only to explain changes.

## Reporting Cadence
- **Daily**: automated alerts on anomalies (spend spikes, conversion drops, site errors). No manual reports.
- **Weekly**: channel performance summary. Focus on trends vs prior week and targets.
- **Monthly**: full performance review. Include MoM and YoY comparisons, campaign-level analysis, budget reconciliation.
- **Quarterly**: strategic review. Attribution analysis, incrementality results, budget reallocation recommendations, competitive landscape shifts.

## Report Layout
- **First**: the north star metric and primary KPIs, each with its % change vs the prior period.
- **Then**: a table by channel, sorted by spend.
- **Last**: campaign detail, only where it explains a change.
- Use one date range for every table. Default to the last 30 days vs the prior 30.
- Keep an executive report short enough to read in one screen.

## Data Storytelling
- Don't just present numbers. Answer: **what happened, why, and what we're doing about it**.
- Lead with the insight, not the data. For example, "conversion rate fell 15% after the landing page changed", not "here is a chart of conversion rate".
- Name the events behind a change (launches, outages, seasonal peaks).

## Anomaly Detection
- Set thresholds for automated alerts: any metric moving > 20% from trailing 7-day average.
- Investigate anomalies within 24 hours. Check for a data or tracking issue first, then for an outside cause.
- Track false positive rate. Tune thresholds to minimize alert fatigue.

## Benchmark Setting
- Set benchmarks from: historical performance (trailing 90-day average), industry data, or competitor analysis.
- Update benchmarks quarterly. Stale benchmarks lose relevance.
- Report performance vs benchmark, not just raw numbers. Context makes data actionable.

## Executive Summary Format
Every report starts with a 3-5 sentence executive summary:
1. Overall performance vs target (on track / ahead / behind).
2. Biggest win this period.
3. Biggest risk or underperformance.
4. Key action items for next period.
