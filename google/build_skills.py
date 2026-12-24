#!/usr/bin/env python3
"""Build google/skills/toffu-*/SKILL.md from skills/*/SKILL.md.

Google's partner plugin guide wants every skill name to start with the partner
brand, and a third-person description with quoted trigger phrases and a "Don't
use for" boundary. The other hosts keep the short names in skills/, so edit the
skill there and run this script. `--check` fails when the copies are stale.
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "google" / "skills"
CONNECT = "connect the server first: https://github.com/toffu-ai/toffu-mcp#connect"
CONNECT_GEMINI = "ask the user to connect Toffu in Gemini first."

DESCRIPTIONS = {
    "ad-account-audit": 'Audits Google Ads and Meta Ads accounts with Toffu and returns a ranked list of findings, each with the numbers that prove it and the money at stake: spend with no conversions, campaigns far over target, budget-limited winners, disapproved ad text, enabled campaigns that do not deliver and tired Meta ad sets. Use when the user asks to "audit my ad account", "run a health check", "what is wrong with my account" or "where am I wasting money". Don\'t use for spend that changed suddenly (use toffu-spend-anomaly-detection) or for checking the conversion numbers themselves (use toffu-conversion-data-check).',
    "attribution-modeling": 'Explains marketing attribution: attribution models, windows, incrementality tests and media mix models. Use when the user asks "why do Google and Meta report different conversions", "which attribution model should I trust" or "what is this channel\'s real impact". Don\'t use for finding faults in the conversion data (use toffu-conversion-data-check).',
    "budget-allocation": 'Recommends how to split budget across ad platforms and campaigns: compares the return of each and proposes budget changes that the user confirms. Use when the user asks "where should I put more budget", "what should I cut" or "rebalance spend between channels". Don\'t use for month-end spend projections (use toffu-pacing-report).',
    "conversion-data-check": 'Checks that the ad platforms\' conversion numbers can be trusted: compares them with the store\'s orders (which the user supplies when Toffu cannot read the store) and finds value-per-conversion jumps, conversions that stop while clicks go on, and recent days still filling in. Use when the user asks "are my conversion numbers right", "can I trust this ROAS" or "why did conversions stop". Don\'t use for choosing an attribution model (use toffu-attribution-modeling).',
    "day-of-week-performance": 'Checks whether some weekdays really perform worse or better in an ad account, week by week, before anyone changes an ad schedule. Use when the user asks "which days convert best", "should I pause ads on weekends" or asks about dayparting. Don\'t use for one sudden spike or drop (use toffu-spend-anomaly-detection).',
    "google-ads-strategy": 'Reviews a Google Ads account\'s structure, bidding and ad copy. Use when the user asks "how should I structure my Google Ads campaigns", "which bidding strategy should I use" or "write responsive search ad headlines". Don\'t use for judging one campaign\'s tCPA or tROAS target (use toffu-google-bid-target-check).',
    "google-bid-target-check": 'Checks each Google Ads campaign\'s Smart Bidding target (Target CPA or Target ROAS) against what the campaign achieved and against the owner\'s own goal, and proposes the smallest target step. Use when the user asks "is my tCPA set right", "why does this Smart Bidding campaign underspend" or "what tROAS should I set". Don\'t use for account structure or ad copy (use toffu-google-ads-strategy).',
    "linkedin-eu-political-check": 'Finds the LinkedIn Ads campaigns that reach the EU and still carry no political-advertising declaration. Use when the user asks about "LinkedIn politicalIntent", "the EU political ad declaration" or "which LinkedIn campaigns must I fix before launch". Don\'t use for LinkedIn Ads performance questions (use toffu-reporting-best-practices).',
    "meta-ads-creative-fatigue": 'Finds tired Meta ads from frequency, CTR decline and CPA drift, and says which to keep, refresh or stop. Use when the user asks "which ads should I refresh", "is this ad fatigued" or "why is Meta performance dropping". Don\'t use for planning creative tests or audiences (use toffu-meta-ads-optimization).',
    "meta-ads-optimization": 'Guides Meta Ads improvements: creative testing, audiences, budget optimization and placements. Use when the user asks "how do I test creatives", "how should I structure my Meta campaigns" or "why did my Meta results change". Don\'t use for ad sets that are Learning limited (use toffu-meta-learning-limited-check) or for tired ads (use toffu-meta-ads-creative-fatigue).',
    "meta-breakdown-check": 'Checks a Meta Ads placement, age, gender or device breakdown before anyone excludes a slice because its cost per result looks high. Use when the user asks to "turn off Audience Network", "drop an age band" or asks "which placements perform worst". Don\'t use for comparing ads or creatives (use toffu-meta-ads-creative-fatigue).',
    "meta-learning-limited-check": 'Finds the Meta ad sets that are stuck in learning or marked Learning limited, says why for each one and what would get it out. Use when the user asks "why is my ad set Learning limited", "is it still in the learning phase" or "should I combine these ad sets". Don\'t use for general Meta Ads advice (use toffu-meta-ads-optimization).',
    "pacing-report": 'Reports month-to-date budget pacing across all connected ad platforms: projects month-end spend for each account against the monthly budget and lists the moves to make this week. Use when the user asks "how are we pacing", "are we on budget" or "what will we spend by month end". Don\'t use for moving budget between channels by return (use toffu-budget-allocation).',
    "reporting-best-practices": 'Builds a marketing performance report with a KPI hierarchy, a cadence and an executive summary. Use when the user asks for "a weekly report", "a monthly client report" or "how did my campaigns do last month". Don\'t use for a year-over-year review (use toffu-year-in-review) or for budget pacing (use toffu-pacing-report).',
    "spend-anomaly-detection": 'Finds spend anomalies across all connected ad platforms: sudden spikes, drops to zero and slow drift. Use when the user asks "did anything unusual happen in spend", "why did spend spike" or "run a morning check". Don\'t use for a full account review (use toffu-ad-account-audit).',
    "year-in-review": 'Builds a year-over-year review of ad performance: this year against last year by month and platform, the Black Friday to Cyber Monday weekend on matched days, and whether the two years can be compared. Use when the user asks for "a year-end review", "this year against last year" or "input for next year\'s plan". Don\'t use for weekly or monthly reports (use toffu-reporting-best-practices).',
}


def render(name: str, names: list) -> str:
    text = (ROOT / "skills" / name / "SKILL.md").read_text(encoding="utf-8")
    body = text.split("---\n", 2)[2]
    if CONNECT not in body:
        raise SystemExit(f"{name}: the 'connect the server' sentence changed; update build_skills.py")
    body = body.replace(CONNECT, CONNECT_GEMINI)
    for other in names:
        body = body.replace(f"`{other}`", f"`toffu-{other}`")
    description = DESCRIPTIONS[name]
    if len(description) > 1024:
        raise SystemExit(f"{name}: description is {len(description)} characters, the limit is 1,024")
    quoted = description.replace("\\", "\\\\").replace('"', '\\"')
    return f'---\nname: toffu-{name}\ndescription: "{quoted}"\n---\n{body}'


def main() -> None:
    names = sorted(p.parent.name for p in (ROOT / "skills").glob("*/SKILL.md"))
    if set(names) != set(DESCRIPTIONS):
        raise SystemExit(f"skills/ and DESCRIPTIONS differ: {set(names) ^ set(DESCRIPTIONS)}")
    unknown = set(re.findall(r"use toffu-([a-z-]+)", " ".join(DESCRIPTIONS.values()))) - set(names)
    if unknown:
        raise SystemExit(f"descriptions name unknown skills: {unknown}")
    stale = []
    for name in names:
        path, text = OUT / f"toffu-{name}" / "SKILL.md", render(name, names)
        if path.exists() and path.read_text(encoding="utf-8") == text:
            continue
        stale.append(name)
        if "--check" not in sys.argv:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding="utf-8")
    listed = {f"./google/skills/toffu-{n}/SKILL.md" for n in names}
    manifest = set(json.loads((ROOT / ".gemini-plugin" / "plugin.json").read_text(encoding="utf-8"))["skills"])
    if manifest != listed:
        raise SystemExit(f"plugin.json lists other skills than skills/: {sorted(manifest ^ listed)}")
    orphans = {p.name for p in OUT.iterdir()} - {f"toffu-{n}" for n in names}
    if orphans:
        raise SystemExit(f"google/skills holds copies with no source, delete them: {sorted(orphans)}")
    if stale and "--check" in sys.argv:
        raise SystemExit(f"stale, run python3 google/build_skills.py: {stale}")
    print(f"{len(names)} skills, {len(stale)} {'written' if stale else 'changed'}")


if __name__ == "__main__":
    main()
