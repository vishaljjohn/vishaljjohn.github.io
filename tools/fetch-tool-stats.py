#!/usr/bin/env python3
"""Collect usage numbers for the coding tools into assets/tool-stats.json (run daily by refresh-data.yml).

Sources:
- GitHub stars/forks (public API; GITHUB_TOKEN raises the rate limit if set).
- GitHub traffic: views/clones per day. GitHub keeps only 14 days, so each run merges the days it sees into
  assets/tool-traffic.json to build a full history. Needs TRAFFIC_TOKEN (fine-grained, Administration: read);
  skipped without it.
- Site click counters from the chat Worker's /stats endpoint (totals only, no personal data).
Each tool gets a "label" (e.g. "1,200+ sessions started · 40 GitHub downloads") once a number passes its threshold.
The Coding Projects page shows that label under the tool name, and the same text is written as the "note" of the
tool's entry in assets/cv.json, so the CV page, chat bot and (rebuilt by the daily job) CV PDF stay current.
"""
import json, os, urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "assets", "tool-stats.json")
HIST = os.path.join(ROOT, "assets", "tool-traffic.json")
WORKER = "https://vishal-chat.vishaljjohn.workers.dev/stats"
OWNER = "vishaljjohn"
# page card id -> GitHub repo (None = no separate repo) and the site click events that count as "uses"
# cv = start of the tool's title in the CV; what = how its site count is worded
TOOLS = {
    "visview": {"repo": "VisView", "uses": [], "cv": "VisView", "what": ""},
    "test-simulator": {"repo": "block-sim", "uses": ["ts:open"], "cv": "Test Simulator", "what": "sessions started"},
    "ankimedref": {"repo": "AnkiMedRef", "uses": ["amr:copy", "amr:ankiweb"], "cv": "AnkiMedRef", "what": "install clicks"},
    "anki-face-control": {"repo": "AnkiFaceControl", "uses": [], "cv": "Anki Face Control", "what": ""},
    "qbank2anki": {"repo": "QBank2Anki", "uses": [], "cv": "QBank2Anki", "what": ""},
    "owensboro-white-flag": {"repo": None, "uses": ["wf:view"], "cv": "Owensboro White Flag", "what": "visits"},
}
MIN_USES, MIN_DOWNLOADS, MIN_STARS = 25, 10, 5
CV = os.path.join(ROOT, "assets", "cv.json")


def nice(n):
    """Round down so the CV never overstates: 1234 -> '1,200+', 87 -> '80+', 12 -> '12'."""
    if n < 20:
        return str(n)
    step = 10 if n < 100 else 50 if n < 1000 else 100 if n < 10000 else 1000
    return f"{n // step * step:,}+"


def label(t, what):
    bits = []
    if what and t.get("uses", 0) >= MIN_USES:
        bits.append(f"{nice(t['uses'])} {what}")
    # GitHub clones ("downloads") are kept in the JSON but not shown: most come from bots, CI and Claude sessions
    # (Dec 2026: 37 clones vs 5 page views), so they would overstate real use on the CV.
    if t.get("release_downloads", 0) >= MIN_DOWNLOADS:
        bits.append(f"{nice(t['release_downloads'])} downloads")
    if t.get("stars", 0) >= MIN_STARS:
        bits.append(f"{nice(t['stars'])} GitHub stars")
    return " · ".join(bits)


def update_cv(out):
    """Write each tool's label into its CV entry's note (removed again if it drops to nothing)."""
    cv = load(CV, None)
    if not cv:
        return
    before = json.dumps(cv)
    for sec in cv.get("sections", []):
        if sec.get("title") != "Software & Tools":
            continue
        for it in sec.get("items", []):
            for tid, cfg in TOOLS.items():
                if it.get("title", "").startswith(cfg["cv"]):
                    lab = out["tools"][tid].get("label")
                    if lab:
                        it["note"] = "Usage: " + lab
                    else:
                        it.pop("note", None)
    if json.dumps(cv) != before:
        save(CV, json.dumps(cv, indent=2, ensure_ascii=False) + "\n")
        print("updated CV usage notes")


def save(path, text):
    """Write via a temp file and rename so a crash never leaves a half-written data file."""
    with open(path + ".tmp", "w") as f:
        f.write(text)
    os.replace(path + ".tmp", path)


def get(url, token=None):
    req = urllib.request.Request(url, headers={"User-Agent": "vishaljohn.com-stats", "Accept": "application/vnd.github+json"})
    if token:
        req.add_header("Authorization", "Bearer " + token)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def count(v):
    """API numbers must be non-negative ints (they end up in labels on the site and in the CV); anything else is 0."""
    return v if type(v) is int and v >= 0 else 0


def load(path, default):
    try:
        with open(path) as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def main():
    gh_token = os.environ.get("GITHUB_TOKEN")
    traffic_token = os.environ.get("TRAFFIC_TOKEN")
    old = load(OUT, {"tools": {}})
    hist = load(HIST, {})
    try:
        site = get(WORKER).get("total", {})
        if not isinstance(site, dict):
            raise ValueError("unexpected /stats shape")
    except Exception as e:  # keep yesterday's numbers if the Worker is unreachable
        print("worker stats unavailable:", e)
        site = None

    out = {"tools": {}}
    for tid, cfg in TOOLS.items():
        prev = old.get("tools", {}).get(tid, {})
        t = {}
        repo = cfg["repo"]
        if repo:
            try:
                r = get(f"https://api.github.com/repos/{OWNER}/{repo}", gh_token)
                t["stars"], t["forks"] = count(r.get("stargazers_count")), count(r.get("forks_count"))
            except Exception as e:
                print(repo, "repo info unavailable:", e)
                t["stars"], t["forks"] = prev.get("stars", 0), prev.get("forks", 0)
            try:  # real downloads: release zips (counted by GitHub, unlike clones)
                rel = get(f"https://api.github.com/repos/{OWNER}/{repo}/releases?per_page=100", gh_token)
                t["release_downloads"] = sum(count(x.get("download_count")) for r in rel for x in r.get("assets", []))
            except Exception as e:
                print(repo, "releases unavailable:", e)
                if "release_downloads" in prev:
                    t["release_downloads"] = prev["release_downloads"]
            if traffic_token:
                h = hist.setdefault(repo, {"views": {}, "clones": {}})
                for kind in ("views", "clones"):
                    try:
                        d = get(f"https://api.github.com/repos/{OWNER}/{repo}/traffic/{kind}", traffic_token)
                        for day in d.get(kind, []):
                            h[kind][str(day["timestamp"])[:10]] = {"count": count(day.get("count")), "uniques": count(day.get("uniques"))}
                    except Exception as e:
                        print(repo, kind, "traffic unavailable:", e)
            h = hist.get(repo)
            if h:
                t["github_views"] = sum(v["uniques"] for v in h["views"].values())
                t["downloads"] = sum(v["uniques"] for v in h["clones"].values())
                days = list(h["views"]) + list(h["clones"])
                if days:
                    t["traffic_since"] = min(days)
        t["uses"] = sum(count(site.get(k)) for k in cfg["uses"]) if site is not None else prev.get("uses", 0)
        lab = label(t, cfg["what"])
        if lab:
            t["label"] = lab
        out["tools"][tid] = t

    update_cv(out)
    if hist:
        save(HIST, json.dumps(hist, indent=1, sort_keys=True) + "\n")
    if out["tools"] != old.get("tools"):
        save(OUT, json.dumps(out, indent=1, sort_keys=True) + "\n")
        print("wrote", OUT)
    else:
        print("no change")


if __name__ == "__main__":
    main()
