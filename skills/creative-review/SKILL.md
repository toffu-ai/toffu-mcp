---
name: creative-review
description: Rank Meta ad creatives by cost per result with Toffu and find fatigue, winners to scale and losers to pause. Use when asked which ads or creatives work, about creative fatigue, or for new creative ideas.
---

# Creative review

1. Call `get_account_context` for the conversion events and target cost.
2. Call `creative_report` for the last 14 days and for the 14 days before. Pass `conversion_events` when the account optimizes for an event other than purchases.
3. For each creative with meaningful spend, compare cost per conversion, CTR and frequency between the two periods.
   - Fatigue: frequency up and CTR down by more than 20%.
   - Winner: cost per conversion below target with stable CTR.
   - Loser: spend above 2x target cost per conversion with no conversion.
4. Show a table: creative title, ad id, spend, conversions, cost per conversion, CTR, frequency, verdict.
5. To pause losers, follow the `safe-bulk-edit` skill (`propose_change` with `level: "ad"` and `set.status: "PAUSED"`).
6. For new creative angles based on the winners, use `send_message`; it returns drafts only.
