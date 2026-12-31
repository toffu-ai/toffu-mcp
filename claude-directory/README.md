# Toffu Ads Manager

Toffu brings your ad accounts into Claude, with 16 skills for the reviews an
agency or in-house marketing team does every week. Ask in plain words; Claude
reads your live accounts through Toffu and answers with the numbers behind each
finding.

It works with Google Ads, Meta Ads, LinkedIn Ads, TikTok Ads, Microsoft Ads and
other ad platforms you connect in Toffu.

## Try asking

- "Audit my Google Ads and Meta Ads accounts. What costs me the most?"
- "Are we on pace with this month's budget?"
- "Did anything unusual happen in spend this week?"
- "Which Meta ads are tired, and which should I keep?"
- "Can I trust these conversion numbers before I move budget?"
- "Build a year-over-year review for my client."

## What is included

| Skill | What you get |
| --- | --- |
| Ad account audit | Google and Meta findings ranked by the money at stake |
| Pacing report | Month-to-date spend against budget, and where the month will end |
| Spend anomaly detection | Spikes, drops to zero and slow drift |
| Budget allocation | Where to move budget between platforms and campaigns |
| Conversion data check | Whether the conversion and ROAS numbers can be trusted |
| Google bid target check | Whether a target CPA or ROAS holds a campaign back |
| Google Ads strategy | Structure, bidding and ad copy |
| Meta creative fatigue | Which ads to keep, refresh or stop |
| Meta breakdown check | Whether a placement or age group should really be excluded |
| Meta learning limited check | Why an ad set is stuck in learning, and the fix |
| Meta Ads optimization | Creative tests, audiences and placements |
| Day-of-week performance | Whether a weekday is really worse, before a schedule change |
| Reporting best practices | Weekly, monthly and client reports |
| Attribution modeling | Why platforms report different conversions |
| Year in review | This year against last year, by month and platform |
| LinkedIn EU political check | Campaigns with no political-advertising declaration |

## Get started

1. Add the plugin, open its page in Claude, and connect Toffu under
   **Connectors**. On Team and Enterprise plans, an Owner adds the connector
   first.
2. Connect an ad platform when Claude gives you the link.
3. Ask one of the questions above.

## What the plugin does with your data

- The plugin holds text only: skills and the address of Toffu's server. It runs
  no code on your computer.
- Every tool call goes to Toffu's hosted server at `mcp.toffu.ai`, which reads
  the ad accounts you connected.
- If a Toffu tool fails, Claude can send Toffu support a report with your
  task, the tool, the error and what was tried.
- If you ask for deeper analysis, Claude can pass that task to Toffu's own
  agent.
- In a workspace that Claude created, you can ask for a weekly report by email.
  Toffu emails a confirmation link; clicking it gives you a Toffu login and
  starts the report.
- To change something, Claude first stores a proposal and shows you a preview.
  Claude is told to apply it only after you confirm. An applied change edits a
  live ad account and can change what you spend. Toffu does not check that you
  confirmed, so review what runs before you leave Claude working alone.
- An owner or admin decides in Toffu, under **AI Settings → MCP write access**,
  whether changes are possible at all. In a workspace you create in Toffu it is
  off until you turn it on. A client workspace has it on when its agency
  workspace does. In a workspace created when Claude first connects,
  it is on from the start.

Toffu needs an account, which the sign-in can create. A workspace created when
Claude first connects starts free, with no card, until its free credits run out
or it has been used on 5 different days, whichever comes first. After that,
reports and new tasks need paid credits or a plan. So do live changes once the 5
days are used, or once the credits run out in a workspace where a change uses
credits. Plans and credits:
https://toffu.ai/pricing

[Support](https://toffu.ai/support) · [Privacy](https://toffu.ai/privacy) · [Terms](https://toffu.ai/terms)
