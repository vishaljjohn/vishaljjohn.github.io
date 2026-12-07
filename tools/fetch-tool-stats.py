#!/usr/bin/env python3
"""Collect usage numbers for the coding tools into assets/tool-stats.json (run daily by refresh-data.yml).

Sources:
- GitHub stars/forks (public API; GITHUB_TOKEN raises the rate limit if set).
- GitHub traffic: views/clones per day. GitHub keeps only 14 days, so each run merges the days it sees into
  assets/tool-traffic.json to build a full history. Needs TRAFFIC_TOKEN (fine-grained, Administration: read);
  skipped without it.
- Site click counters from the chat Worker's /stats endpoint (totals only, no personal data).
The Coding Projects page reads tool-stats.json and shows a number only once it is big enough (see the page script).
"""
import json, os, urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "assets", "tool-stats.json")
HIST = os.path.join(ROOT, "assets", "tool-traffic.json")
WORKER = "https://vishal-chat.vishaljjohn.workers.dev/stats"
OWNER = "vishaljjohn"
# page card id -> GitHub repo (None = no separate repo) and the site click events that count as "uses"
TOOLS = {
    "test-simulator": {"repo": "block-sim", "uses": ["ts:open"]},
    "ankimedref": {"repo": "AnkiMedRef", "uses": ["amr:copy", "amr:ankiweb"]},
    "anki-face-control": {"repo": "AnkiFaceControl", "uses": []},
    "qbank2anki": {"repo": "QBank2Anki", "uses": []},
    "owensboro-white-flag": {"repo": None, "uses": ["wf:view"]},
}


def get(url, token=None):
    req = urllib.request.Request(url, headers={"User-Agent": "vishaljohn.com-stats", "Accept": "application/vnd.github+json"})
    if token:
        req.add_header("Authorization", "Bearer " + token)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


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
                t["stars"], t["forks"] = r.get("stargazers_count", 0), r.get("forks_count", 0)
            except Exception as e:
                print(repo, "repo info unavailable:", e)
                t["stars"], t["forks"] = prev.get("stars", 0), prev.get("forks", 0)
            if traffic_token:
                h = hist.setdefault(repo, {"views": {}, "clones": {}})
                for kind in ("views", "clones"):
                    try:
                        d = get(f"https://api.github.com/repos/{OWNER}/{repo}/traffic/{kind}", traffic_token)
                        for day in d.get(kind, []):
                            h[kind][day["timestamp"][:10]] = {"count": day["count"], "uniques": day["uniques"]}
                    except Exception as e:
                        print(repo, kind, "traffic unavailable:", e)
            h = hist.get(repo)
            if h:
                t["github_views"] = sum(v["uniques"] for v in h["views"].values())
                t["downloads"] = sum(v["uniques"] for v in h["clones"].values())
                t["traffic_since"] = min(list(h["views"]) + list(h["clones"]) or [None]) if (h["views"] or h["clones"]) else None
        t["uses"] = sum(site.get(k, 0) for k in cfg["uses"]) if site is not None else prev.get("uses", 0)
        out["tools"][tid] = t

    if hist:
        with open(HIST, "w") as f:
            json.dump(hist, f, indent=1, sort_keys=True)
            f.write("\n")
    if out["tools"] != old.get("tools"):
        with open(OUT, "w") as f:
            json.dump(out, f, indent=1, sort_keys=True)
            f.write("\n")
        print("wrote", OUT)
    else:
        print("no change")


if __name__ == "__main__":
    main()
