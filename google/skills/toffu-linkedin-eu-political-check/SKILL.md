---
name: toffu-linkedin-eu-political-check
description: "Finds the LinkedIn Ads campaigns that reach the EU and still carry no political-advertising declaration. Use when the user asks about \"LinkedIn politicalIntent\", \"the EU political ad declaration\" or \"which LinkedIn campaigns must I fix before launch\". Don't use for LinkedIn Ads performance questions (use toffu-reporting-best-practices)."
---

Use the Toffu tools. This skill only reads; it never changes an account.

The Toffu tools come from the Toffu MCP server (`https://mcp.toffu.ai/mcp`) and read the user's live ad accounts. If they are not loaded, ask the user to connect Toffu in Gemini first.

# LinkedIn EU political declaration check

LinkedIn's Marketing API recent changes page says: "Starting December 15, 2026, EU-targeted campaigns created without a political intent declaration will be rejected with a 400 error." The declaration is the campaign field `politicalIntent`: `POLITICAL`, `NOT_POLITICAL` or `NOT_DECLARED`. LinkedIn does not allow political ads in the EU, so a normal advertiser declares `NOT_POLITICAL`. Sources: https://learn.microsoft.com/en-us/linkedin/marketing/integrations/recent-changes and https://learn.microsoft.com/en-us/linkedin/marketing/integrations/ads/account-structure/create-and-manage-campaigns

What LinkedIn has not said: what happens to a campaign that already exists with `NOT_DECLARED` (the notice speaks of campaigns "created" without one), which countries count as "the EU region", and whether the EEA countries outside the EU count. Say so in the answer; do not guess.

## Steps

1. Call `get_account_context` and find the connected LinkedIn Ads accounts. Check each one; if there are many, ask the user which clients to check first. If the list says more accounts were not listed, tell the user how many accounts were not listed and not checked.
2. For each account, call `list_ad_sets` with `platform` "linkedin_ads", its `account_id`, and `filters` `{"status": ["ACTIVE", "PAUSED", "DRAFT"], "include_targeting": true}`. On LinkedIn an ad set is a campaign (the campaign group is the campaign). Each row has `name`, `status`, `politicalIntent`, `campaignGroup`, `targetingCriteria` and, when the names could be read, `targetingCriteria_decoded`, whose `countries` list gives location names as `{"urn", "name"}`.
3. Keep the rows whose `politicalIntent` is `NOT_DECLARED` or empty.
4. For each kept row, take the locations from `targetingCriteria.include`: every `urn:li:geo` id under the `urn:li:adTargetingFacet:locations` or `urn:li:adTargetingFacet:profileLocations` facet. Look up each id's name in `targetingCriteria_decoded.countries`. Mark the row "reaches the EU" when a location is an EU country, a place inside one, or a region that contains EU countries ("Europe", "EMEA", "European Union"). Mark it "EEA, unclear" for Norway, Iceland or Liechtenstein. When an included id has no name there, or the row has no `targetingCriteria_decoded`, list the id and mark the row "check location"; never count it as outside the EU.
5. If the answer says rows were cut, check one account at a time, or one status at a time.

## Output

Lead with one line: "<N> campaigns reach the EU without a political declaration, in <M> accounts."

Then a table per account, most urgent first (ACTIVE, then PAUSED, then DRAFT): campaign name, status, the EU locations, and `politicalIntent`. Then list the "check location" and "EEA, unclear" campaigns with their ids and the location ids or names. Then a short count of the undeclared campaigns that do not reach the EU (without those two groups), and of the campaigns already declared.

End with what to do, and leave the change to the user:
- The declaration belongs to the advertiser. The client confirms that the ads are not political before anyone sets `NOT_POLITICAL`.
- Set it in Campaign Manager. The schema says the field "can be updated when the targeting of campaign changes"; it does not say an update of that field alone is accepted.
- Ask every tool that creates LinkedIn campaigns for the client (bulk editors, schedulers, agents) whether it sends a declared `politicalIntent`.
- A duplicate of an undeclared EU campaign made after 15 December needs the declaration too.

## Pitfalls

- Do not report `NOT_DECLARED` on a campaign that targets only non-EU countries as a problem. Count it, but list the EU ones.
- Do not count ARCHIVED or REMOVED campaigns.
- A location under `targetingCriteria.exclude` does not make a campaign EU-targeted. `targetingCriteria_decoded.countries` names included and excluded locations alike, so never read the locations from it alone.
- Never change `politicalIntent` from this skill. Toffu cannot change it on an existing campaign: the user sets it in LinkedIn Campaign Manager, per campaign, after the client's confirmation.
