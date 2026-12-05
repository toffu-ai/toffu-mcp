---
name: safe-bulk-edit
description: Make bulk ad changes (budgets, pause, enable) safely with Toffu: stage, preview, confirm, apply, verify, undo. Use for any change to a live ad account, especially across many campaigns, ad sets or ads.
---

# Safe bulk edit

Every change to a live ad account goes through this sequence. No step is optional.

1. **Resolve ids.** Use `list_campaigns` (or `query_campaign_performance` at `level: "adset"` or `"ad"`) to get the exact ids. Never act on a name match alone. When two objects share a name, ask.
2. **Stage.** Put all operations in one `propose_change` call (budgets and status), or use the matching `propose_update_*` tool for other fields. Budgets are in major currency units (100 = 100 USD, not cents).
3. **Preview.** Show the user the returned current -> new diff as a table, with the total daily budget before and after. State the proposal id.
4. **Confirm.** Wait for an explicit yes for this preview. A yes to an earlier plan is not a yes to this preview. Proposals expire after 1 hour; stage again if needed.
5. **Apply.** Call `apply_change` with the proposal id. Server-side budget limits still apply; report any operation the server refused.
6. **Verify.** Read the objects again (`list_campaigns` or `query_campaign_performance`) and confirm each new value.
7. **Undo.** When the user asks to revert, call `undo_change` with the proposal id (available for 24 hours). It is refused when someone changed the objects since; then say so and stage a new change.

Never split one requested change into many applies to skip the preview. Never apply a change the user did not see.
