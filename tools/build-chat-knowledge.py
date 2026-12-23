#!/usr/bin/env python3
"""Builds assets/chat-knowledge.json: everything the site says about Vishal, cut into
small passages the chat Worker can search.

Sources: the CV (assets/cv.json), publications (+ live citation counts), presentations,
Medium essays (assets/medium.json), and the readable text of every page.

The Worker (cloudflare-worker.js) downloads this file, picks the passages that best match
each question, and gives them to the AI, so new site content reaches the chatbot without
redeploying the Worker. Run after changing any page or data file:
    python3 tools/build-chat-knowledge.py
(The daily refresh-data workflow also runs it.)
"""
import glob, hashlib, html, json, os, re
from html.parser import HTMLParser

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SITE = "https://www.vishaljohn.com/"
OUT = os.path.join(ROOT, "assets", "chat-knowledge.json")
MAX = 900          # characters per passage
SKIP_PAGES = {"pages/thanks.html", "pages/card.html", "404.html", "index.html", "index_classic.html"}


def load(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)


def clean(s):
    s = html.unescape(re.sub(r"\*\*(.+?)\*\*", r"\1", str(s or "")))
    return re.sub(r"\s+", " ", s).strip()


chunks = []


def add(title, text, url, kind):
    text = clean(text)
    if len(text) < 60 or re.search(r"drag to spin|click a photo to enlarge", text, re.I) and len(text) < 120:
        return
    # split long text on sentence boundaries
    while text:
        if len(text) <= MAX:
            part, text = text, ""
        else:
            cut = text.rfind(". ", 0, MAX)
            cut = cut + 1 if cut > MAX // 2 else MAX
            part, text = text[:cut].strip(), text[cut:].strip()
        chunks.append({"t": clean(title), "u": url, "k": kind, "x": part})


# ---- CV ----
cv = load("assets/cv.json")
CVURL = SITE + "pages/about.html"
add("CV header", f"{cv['name']}. {cv['headline']}. {cv.get('location','')}. Contact: "
    + ", ".join(c["label"] for c in cv.get("contact", [])), CVURL, "cv")
for sec in cv["sections"]:
    if sec.get("hidden") or sec.get("source"):
        continue
    items = [i for i in sec.get("items", []) if not i.get("hidden")]
    if sec.get("type") == "list":
        add("CV: " + sec["title"], "; ".join(i["text"] + (f" ({i['dates']})" if i.get("dates") else "") for i in items), CVURL, "cv")
    elif sec.get("type") == "skills":
        add("CV: " + sec["title"], "; ".join(f"{i['label']}: {i['text']}" for i in items), CVURL, "cv")
    else:
        for i in items:
            parts = [i["title"], i.get("org", ""), i.get("location", ""), i.get("dates", ""), i.get("note", "")]
            add(f"CV: {sec['title']}: {i['title']}", ". ".join(p for p in parts if p) + ". " + " ".join(i.get("bullets", [])), CVURL, "cv")

# ---- Publications (with citation counts) ----
cites = {}
try:
    cites = {k.lower(): v for k, v in load("assets/citations.json").get("counts", {}).items()}
except FileNotFoundError:
    pass
for p in load("assets/publications.json")["data"]:
    n = cites.get(str(p.get("doi", "")).lower())
    url = SITE + "pages/papers/" + p["slug"] + ".html" if p.get("slug") else SITE + "pages/publications.html"
    add("Publication: " + p["title"],
        f"Paper: \"{p['title']}\". {p['journal']}, {p.get('year_detail') or p.get('year')}. Authors: {p['authors']}. "
        + (f"Vishal's role: {p['role']}. " if p.get("role") else "")
        + (f"Cited {n} times (OpenAlex). " if n is not None else "")
        + (f"DOI {p['doi']}. " if p.get("doi") else "")
        + "In plain words: " + clean(p.get("plain") or p.get("abstract", "")), url, "publication")

# ---- Presentations ----
for p in load("assets/presentations.json")["data"]:
    add("Presentation: " + p["title"],
        f"{(p.get('type') or 'presentation').capitalize()}: \"{p['title']}\" at {p['conference']}"
        + (f", {p['location']}" if p.get("location") else "") + f", {p.get('date', p.get('year'))}. Authors: {p['authors']}. "
        + clean(p.get("note", "")), SITE + "pages/publications.html", "presentation")

# ---- Medium essays (the "k" stays "newsletter": the Worker knows it by that name) ----
try:
    for m in load("assets/medium.json").get("items", []):
        add("Essay: " + m["title"],
            f"Medium essay \"{m['title']}\" ({m.get('pubDate','')[:16]}, {m.get('minutes','?')} min read): "
            + clean(m.get("text") or m.get("preview", "")), m.get("link") or SITE + "pages/blog.html", "newsletter")
except FileNotFoundError:
    pass


# ---- Page text ----
class Text(HTMLParser):
    """Readable text inside .main-content / <main>, split at headings."""
    SKIP = {"script", "style", "noscript", "svg", "button", "nav", "header", "footer", "form", "select", "template"}
    VOID = {"br", "img", "input", "hr", "meta", "link", "source", "area", "col", "embed", "wbr", "track", "param"}

    def __init__(self):
        super().__init__()
        self.stack, self.depth_main, self.skip = [], 0, 0
        self.sections, self.head, self.buf, self.in_h, self.title, self.in_title = [], "", [], False, "", False

    def handle_starttag(self, tag, attrs):
        if tag == "title":
            self.in_title = True
        if tag in self.VOID:
            return
        a = dict(attrs)
        cls = a.get("class") or ""
        is_main = tag == "main" or "main-content" in cls.split()
        hidden = "hidden" in a or a.get("aria-hidden") == "true"
        self.stack.append((tag, is_main, tag in self.SKIP or hidden))
        if is_main:
            self.depth_main += 1
        if tag in self.SKIP or hidden:
            self.skip += 1
        if tag in ("h1", "h2", "h3") and self.depth_main and not self.skip:
            self.flush(); self.in_h = True; self.head = ""
        if tag not in ("b", "strong", "i", "em", "u", "sup", "sub", "small", "code", "abbr", "mark"):
            self.buf.append(" ")   # keep neighbouring badges/labels from running together

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag in self.VOID:
            return
        while self.stack:
            t, is_main, sk = self.stack.pop()
            if is_main:
                self.depth_main -= 1
            if sk:
                self.skip -= 1
            if t == tag:
                break
        if tag in ("h1", "h2", "h3"):
            self.in_h = False
        elif tag not in ("b", "strong", "i", "em", "u", "sup", "sub", "small", "code", "abbr", "mark"):
            self.buf.append(" ")

    def handle_data(self, d):
        if self.in_title:
            self.title += d
        if not self.depth_main or self.skip:
            return
        if self.in_h:
            self.head += d
        else:
            self.buf.append(d)

    def flush(self):
        t = clean("".join(self.buf))
        if t:
            self.sections.append((clean(self.head), t))
        self.buf = []


pages = sorted(glob.glob(os.path.join(ROOT, "pages", "*.html")) + glob.glob(os.path.join(ROOT, "pages", "papers", "*.html"))
               + [os.path.join(ROOT, "owensborowhiteflag.html")])
for f in pages:
    rel = os.path.relpath(f, ROOT).replace(os.sep, "/")
    if rel in SKIP_PAGES or rel.endswith("about.html"):   # the About page's CV is covered above
        if not rel.endswith("about.html"):
            continue
    p = Text()
    p.feed(open(f, encoding="utf-8").read()); p.flush()
    title = clean(p.title).split("|")[0].split(" - ")[0].strip() or rel
    for head, text in p.sections:
        if rel.endswith("about.html") and head.lower().startswith(("education", "research", "publications", "presentations")):
            continue
        add(f"{title}" + (f": {head}" if head and head.lower() not in title.lower() else ""), text, SITE + rel, "page")

# drop exact duplicates (shared blocks repeated across pages)
seen, out = set(), []
for c in chunks:
    key = c["x"][:200]
    if key in seen:
        continue
    seen.add(key); out.append(c)

data = {"v": hashlib.sha1(json.dumps(out, sort_keys=True).encode()).hexdigest()[:10], "chunks": out}
with open(OUT + ".tmp", "w", encoding="utf-8") as f:   # temp file + rename: never leave a half-written file
    json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
os.replace(OUT + ".tmp", OUT)
print(f"Wrote {OUT}: {len(out)} passages, {os.path.getsize(OUT) // 1024} KB, version {data['v']}")
