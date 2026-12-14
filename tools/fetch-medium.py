#!/usr/bin/env python3
"""Saves the latest Medium posts (title, preview, image) to assets/medium.json.

Browsers can't read Medium's feed directly (no CORS), so a scheduled GitHub
Action runs this and commits the result. Run it by hand with:
    python3 tools/fetch-medium.py
"""
import html, json, os, re, sys, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

FEED = "https://medium.com/feed/@vishaljjohn"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "medium.json")
CONTENT = "{http://purl.org/rss/1.0/modules/content/}encoded"
PREVIEW_WORDS = 42


def safe_url(u, hosts):
    """Only https links to Medium's own hosts reach the site (blocks javascript:/data: and look-alike domains)."""
    u = (u or "").strip()
    host = urllib.parse.urlsplit(u).hostname or ""
    return u if u.startswith("https://") and any(host == h or host.endswith("." + h) for h in hosts) else ""


def plain(s, limit):
    """Plain text, no control characters, capped length. The pages must still escape it when rendering."""
    return re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", s or "").strip()[:limit]

req = urllib.request.Request(FEED, headers={"User-Agent": "Mozilla/5.0 (vishaljohn.com feed)"})
root = ET.fromstring(urllib.request.urlopen(req, timeout=30).read())

items = []
for it in root.iter("item"):
    body = it.findtext(CONTENT) or ""
    # first real picture (skip Medium's 1x1 tracking pixel)
    image = next((u for u in re.findall(r'<img[^>]+src="([^"]+)"', body) if "/_/stat" not in u), "")
    # readable text: drop figures and headings, keep paragraphs
    paras = re.findall(r"<p[^>]*>(.*?)</p>", re.sub(r"<figure.*?</figure>", " ", body, flags=re.S), re.S)
    # a paragraph with no closing punctuation is Medium's subtitle: separate it from the next paragraph
    pieces = [html.unescape(re.sub(r"<[^>]+>", "", p)).strip() for p in paras]
    pieces = [x + " —" if x and x[-1] not in ".!?…:;\"'”’)" else x for x in pieces if x]
    text = " ".join(pieces).strip()
    words = text.split()
    preview = " ".join(words[:PREVIEW_WORDS]).rstrip(",;:—-") + ("…" if len(words) > PREVIEW_WORDS else "")
    items.append({
        "title": plain(it.findtext("title"), 300),
        "link": safe_url((it.findtext("link") or it.findtext("guid") or "").split("?")[0], ("medium.com",)),
        "pubDate": plain(it.findtext("pubDate"), 64),
        "image": safe_url(image, ("medium.com", "miro.medium.com", "cdn-images-1.medium.com")),
        "preview": plain(preview, 600),
        "minutes": max(1, round(len(words) / 225)),
        "topics": [plain(c.text, 60) for c in it.findall("category") if c.text][:10],
        # a longer excerpt so the chat bot can answer questions about the post
        "text": plain(" ".join(words[:700]), 8000),
    })

items = [i for i in items if i["title"] and i["link"]]   # drop anything without a real title and Medium link
if not items:
    sys.exit("feed returned no posts; keeping the existing file")

with open(OUT + ".tmp", "w") as f:   # temp file + rename, so a crash can never leave a half-written file
    json.dump({"source": FEED, "items": items}, f, indent=2, ensure_ascii=False)
    f.write("\n")
os.replace(OUT + ".tmp", OUT)
print(f"saved {len(items)} posts")
