#!/usr/bin/env python3
"""Build claude-directory/skills/ from skills/. Edit the skill in skills/, then run this script.

Claude's plugin directory installs only this folder and does not load symbolic
links, so it needs its own copies. `--check` fails when a copy is stale.
"""
import pathlib
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "claude-directory" / "skills"
CONNECT = "connect the server first: https://github.com/toffu-ai/toffu-mcp#connect"
CONNECT_CLAUDE = "ask the user to connect Toffu on the plugin's page in Claude, then continue."


def build() -> dict:
    extra = [str(p.relative_to(ROOT)) for p in (ROOT / "skills").rglob("*") if p.is_file() and p.name != "SKILL.md"]
    if extra:
        raise SystemExit(f"this script copies only SKILL.md files; teach it to copy: {extra}")
    out = {}
    for path in sorted((ROOT / "skills").glob("*/SKILL.md")):
        text = path.read_text(encoding="utf-8")
        if CONNECT not in text:
            raise SystemExit(f"{path.parent.name}: the 'connect the server' sentence changed; update this script")
        out[path.parent.name] = text.replace(CONNECT, CONNECT_CLAUDE)
    return out


def main() -> None:
    want = build()
    have = {p.parent.name: p.read_text(encoding="utf-8") for p in OUT.glob("*/SKILL.md")}
    stale = sorted(n for n in want.keys() | have.keys() if want.get(n) != have.get(n))
    if "--check" in sys.argv:
        if stale:
            raise SystemExit(f"stale, run python3 build_claude_directory.py: {stale}")
    else:
        for name in stale:
            if name not in want:
                shutil.rmtree(OUT / name)
                continue
            (OUT / name).mkdir(parents=True, exist_ok=True)
            (OUT / name / "SKILL.md").write_text(want[name], encoding="utf-8")
    print(f"{len(want)} skills, {len(stale)} {'stale' if '--check' in sys.argv else 'written'}")


if __name__ == "__main__":
    main()
