#!/usr/bin/env python3
"""Builds the parts of the site that are generated. Run after any change:
    python3 tools/build.py

- Stamps tools/partials/header.html and footer.html into every page
- Generates a shareable page for each paper in assets/publications.json
- Generates the short links (/cv, /book, /rockcancer, ...)
- Rewrites sitemap.xml
- Creates missing project-tile thumbnails in images/thumbs/ and gallery photo copies in images/gallery/

The result is plain HTML, so GitHub Pages serves it with no build step.
Share images are separate: python3 tools/build-share-images.py
"""
import datetime, glob, html, json, os, re, subprocess, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
os.chdir(ROOT)
CURRENT = {"index_classic.html": "home", "pages/about.html": "about", "pages/blog.html": "blog",
           "pages/publications.html": "publications", "pages/guestbook.html": "guestbook",
           "pages/contact.html": "contact"}


def partial(name, page):
    text = open(f"tools/partials/{name}.html").read().rstrip("\n")
    if page == "404.html":                 # served at any missing URL, so links must be absolute
        root, pages = "/", "/pages/"
    elif page.count("/") == 2:             # pages/papers/*.html
        root, pages = "../../", "../"
    elif page.startswith("pages/"):
        root, pages = "../", ""
    else:
        root, pages = "", "pages/"
    text = text.replace("{{root}}", root).replace("{{pages}}", pages)
    cur = CURRENT.get(page)
    return re.sub(r"\{\{current:(\w+)\}\}", lambda m: ' aria-current="page"' if m.group(1) == cur else "", text)


def stamp(page, name, s):
    pattern = rf"<!-- site:{name} -->.*?<!-- /site:{name} -->"
    block = f"<!-- site:{name} -->\n{partial(name, page)}\n<!-- /site:{name} -->"
    if not re.search(pattern, s, re.S):
        sys.exit(f"{page}: missing site:{name} markers")
    return re.sub(pattern, lambda m: block, s, count=1, flags=re.S)


SHORT_LINKS = {
    "cv": "pages/about.html#cv", "book": "pages/childrensbook.html", "rockcancer": "pages/rockcancer.html",
    "pubs": "pages/publications.html", "contact": "pages/contact.html", "card": "pages/card.html",
    "biodesign": "pages/bluegrassbiodesign.html", "mircore": "pages/mircore.html", "newsletter": "pages/blog.html",
    "whiteflag": "owensborowhiteflag.html",
}


def short_links():
    for name, target in SHORT_LINKS.items():
        os.makedirs(name, exist_ok=True)
        url = "https://www.vishaljohn.com/" + target
        page = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Vishal John</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="{url}">
<meta http-equiv="refresh" content="0; url=/{target}">
<script>location.replace("/{target}");</script>
</head>
<body><a href="/{target}">Continue to vishaljohn.com/{target}</a></body>
</html>
"""
        path = f"{name}/index.html"
        if not os.path.exists(path) or open(path).read() != page:
            open(path, "w").write(page)


def slugify(title):
    return re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:60].rstrip("-")


# Referrer policy + Content-Security-Policy (same as the hand-written pages; skipped on Google Translate's copy)
HEAD_SECURITY = '<meta name="referrer" content="strict-origin-when-cross-origin">\n    <script>/* Content-Security-Policy, skipped on Google Translate\'s copy (it adds its own scripts) */(function(){if(/\\.translate\\.goog$/.test(location.hostname))return;var m=document.createElement("meta");m.httpEquiv="Content-Security-Policy";m.content="default-src \'self\'; script-src \'self\' \'unsafe-inline\'; style-src \'self\' \'unsafe-inline\' https://cdnjs.cloudflare.com; font-src \'self\' data: https://cdnjs.cloudflare.com; img-src \'self\' data: blob: https:; media-src \'self\' blob: https:; connect-src \'self\' https://vishal-chat.vishaljjohn.workers.dev; frame-src \'none\'; worker-src \'self\'; object-src \'none\'; base-uri \'self\'; form-action \'self\' https://vishal-chat.vishaljjohn.workers.dev";document.head.appendChild(m);})();</script>'


PAPER = """<!DOCTYPE html>
<html lang="en">
<head>
<script>(function(){{try{{if(localStorage.getItem("vj-theme")==="dark")document.documentElement.classList.add("dark");}}catch(e){{}}}})();</script>
    <meta charset="UTF-8">
    {security}
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title} | Vishal John</title>
    <meta name="description" content="{desc}">
    <meta name="author" content="Vishal John">
    <link rel="canonical" href="https://www.vishaljohn.com/pages/papers/{slug}.html">
    <meta name="citation_title" content="{title}">
    {citation_authors}
    <meta name="citation_journal_title" content="{journal}">
    <meta name="citation_publication_date" content="{year}">
    <meta name="citation_doi" content="{doi}">
    <meta property="og:type" content="article">
    <meta property="og:title" content="{title}">
    <meta property="og:description" content="{desc}">
    <meta property="og:url" content="https://www.vishaljohn.com/pages/papers/{slug}.html">
    <meta property="og:image" content="https://www.vishaljohn.com/assets/og/papers/{slug}.jpg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:site_name" content="Vishal John">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="{title}">
    <meta name="twitter:description" content="{desc}">
    <meta name="twitter:image" content="https://www.vishaljohn.com/assets/og/papers/{slug}.jpg">
    <script type="application/ld+json">{jsonld}</script>
    <link rel="icon" type="image/svg+xml" href="../../assets/favicon.svg">
    <link rel="apple-touch-icon" href="../../assets/icons/apple-touch-icon.png">
    <meta name="theme-color" content="#ffffff">
    <link rel="preconnect" href="https://cdnjs.cloudflare.com" crossorigin>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.1/css/all.min.css" integrity="sha512-+4zCK9k+qNFUR5X+cKL9EIR+ZOhtIloNl9GIKS57V1MyNsYpYcUrUeQc9vNfzsWfV28IaLL3i96P9sdNyeRssA==" crossorigin="anonymous" referrerpolicy="no-referrer">
    <link rel="stylesheet" href="../../assets/base.css">
    <link rel="stylesheet" href="../../assets/site.css">
</head>
<body class="project-page">
<!-- site:header -->
<!-- /site:header -->
<div class="container">
<div class="main-content paper-page">
<a class="ph-link" href="../publications.html"><i class="fas fa-arrow-left" aria-hidden="true"></i> All publications</a>
<h2>{title}</h2>
<p class="ph-role">{authors}</p>
<p class="ph-role"><em>{journal}</em>, {detail}. doi:{doi}</p>
<div class="paper-summary"><p class="paper-label">In plain English</p><p>{plain}</p></div>
<div class="paper-summary"><p class="paper-label">For scientists</p><p>{abstract}</p></div>
<div class="paper-actions">
<a class="pub-link" href="{url}" target="_blank" rel="noopener">Read the paper</a>
<button type="button" class="btn-secondary" id="copyCite" data-cite="{cite}">Copy citation</button>
<a class="btn-secondary" href="../publications.html">See all publications</a>
</div>
</div>
</div>
<!-- site:footer -->
<!-- /site:footer -->
<script src="../../assets/paper-cite.js" defer></script>
<script src="../../assets/site.js" defer></script>
<script src="../../assets/chat-widget.js" defer></script>
<script src="../../assets/theme.js"></script>
<script src="../../assets/translate.js" defer></script>
</body>
</html>
"""


def paper_jsonld(p, names):
    """schema.org ScholarlyArticle for search engines, built from publications.json."""
    site = "https://www.vishaljohn.com/"
    authors = [{"@type": "Person", "name": "Vishal John", "url": site} if n == "John V" else {"@type": "Person", "name": n} for n in names]
    ld = {"@context": "https://schema.org", "@type": "ScholarlyArticle", "headline": p["title"], "name": p["title"],
          "author": authors, "datePublished": str(p.get("year", "")),
          "isPartOf": {"@type": "Periodical", "name": p.get("journal", "")},
          "publisher": {"@type": "Organization", "name": p.get("journal", "")},
          "url": site + "pages/papers/" + p["slug"] + ".html", "abstract": p.get("abstract", "")}
    if p.get("doi"):
        ld["identifier"] = {"@type": "PropertyValue", "propertyID": "DOI", "value": p["doi"]}
        ld["sameAs"] = "https://doi.org/" + p["doi"]
    s = json.dumps(ld, ensure_ascii=False).replace("</", "<\\/")
    return s


def ama_name(n):
    """'Rebecca W. Gao' -> 'Gao RW'; names already written 'Wadden J' are left alone (same rule as the Publications page)."""
    parts = n.replace(".", " ").split()
    if len(parts) < 2 or re.fullmatch(r"[A-Z]{1,3}", parts[-1]):
        return n
    return parts[-1] + " " + "".join(w[0].upper() for w in parts[:-1])


def cite_paper(p):
    """The AMA-style citation the Publications page copies (first 3 authors + et al. when there are more than 6)."""
    plain = lambda t: re.sub(r"\s+", " ", str(t or "").replace("**", "").replace("†", "")).strip()
    raw = re.sub(r"\.\s*$", "", plain(p["authors"]))
    raw = re.sub(r"\s*\(\d+ authors\)", "", raw)
    names = [ama_name(a) for a in re.split(r",\s*", raw) if a and a not in ("…", "et al")]
    if len(names) > 6:
        names = names[:3] + ["et al"]
    journal = re.sub(r"\s*\(Nature\)$", "", p["journal"])
    return ", ".join(names) + ". " + plain(p["title"]) + ". " + journal + ". " + str(p.get("year_detail", "")) + "." + (" doi:" + p["doi"] if p.get("doi") else "")


def paper_pages():
    path = "assets/publications.json"
    data = json.load(open(path))
    changed = False
    os.makedirs("pages/papers", exist_ok=True)
    keep = set()
    for p in data["data"]:
        if not p.get("slug"):
            p["slug"] = slugify(p["title"])
            changed = True
        e = lambda k: html.escape(str(p.get(k, "")), quote=True)
        names = [a.strip() for a in re.sub(r"\s*\(\d+ authors\)|\.$|†|\*\*", "", p["authors"]).split(",") if a.strip() not in ("…", "et al", "")]
        authors = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", html.escape(p["authors"]))
        full = p.get("plain") or p.get("abstract", "")
        desc = html.escape(full, quote=True)
        cut = 157
        while len(desc) > 160:   # search results show about 160 characters (counted as written in the HTML); end on a whole word
            desc = html.escape(full[:cut].rsplit(" ", 1)[0].rstrip(",;:—-") + "…", quote=True)
            cut -= 5
        out = PAPER.format(title=e("title"), desc=desc, slug=p["slug"], journal=e("journal"), year=e("year"), doi=e("doi"),
                           detail=e("year_detail"), authors=authors, plain=e("plain"), abstract=e("abstract"), url=e("url"), cite=html.escape(cite_paper(p), quote=True),
                           jsonld=paper_jsonld(p, names), security=HEAD_SECURITY, citation_authors="\n    ".join(f'<meta name="citation_author" content="{html.escape(n, quote=True)}">' for n in names))
        f = f"pages/papers/{p['slug']}.html"
        keep.add(f)
        old = open(f).read() if os.path.exists(f) else None
        new = stamp(f, "footer", stamp(f, "header", out))
        if new != old:
            open(f, "w").write(new)
            print("wrote", f)
    for f in glob.glob("pages/papers/*.html"):
        if f not in keep:
            os.remove(f)
            print("removed", f)
    if changed:
        open(path, "w").write(json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def sitemap():
    skip = {"404.html", "pages/thanks.html"}
    pages = ["index.html", "index_classic.html", "owensborowhiteflag.html"] + sorted(glob.glob("pages/*.html")) + sorted(glob.glob("pages/papers/*.html"))
    def lastmod(p):
        # date of the last commit that touched the page, so search engines know what changed
        try:
            d = subprocess.run(["git", "log", "-1", "--format=%cs", "--", p], capture_output=True, text=True).stdout.strip()
        except OSError:
            d = ""
        return d or datetime.date.fromtimestamp(os.path.getmtime(p)).isoformat()
    body = "\n".join(
        f"  <url><loc>https://www.vishaljohn.com/{'' if p == 'index.html' else p}</loc><lastmod>{lastmod(p)}</lastmod></url>" for p in pages if p not in skip)
    new = f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{body}\n</urlset>\n'
    if not os.path.exists("sitemap.xml") or open("sitemap.xml").read() != new:
        open("sitemap.xml", "w").write(new)


def gallery_photos():
    """Project-page galleries: 1000px copies for the carousel and 168px ones for its thumbnails (images/gallery/).
    New cards can just use src="../images/photo.jpg"; the original moves to data-full, which the enlarged view opens."""
    for page in sorted(glob.glob("pages/*.html")):
        html = open(page).read()
        def fix(m):
            tag = m.group(0)
            src = re.search(r'\ssrc="\.\./images/((?!gallery/)[^"]+)"', tag)
            if not src:
                return tag
            name = src.group(1)
            out = "gallery/" + name.replace("/", "-") + ".webp"
            try:
                from PIL import Image, ImageOps
            except ImportError:
                print("gallery: install Pillow to create", out)
                return tag
            os.makedirs("images/gallery/t", exist_ok=True)
            im = ImageOps.exif_transpose(Image.open("images/" + name)).convert("RGB")
            for size, dest, q in ((1000, out, 80), (168, out.replace("gallery/", "gallery/t/"), 72)):
                c = im.copy()
                c.thumbnail((size, size) if size > 200 else (size * 2, size), Image.LANCZOS)
                c.save("images/" + dest, "WEBP", quality=q, method=6)
            return tag.replace(src.group(0), ' src="../images/%s" data-full="../images/%s"' % (out, name))
        done = re.sub(r'(?<=<div class="spin-card")[^>]*>\s*(?:<a[^>]*>\s*)?<img\b[^>]*>', fix, html)
        if done != html:
            open(page, "w").write(done)
            print("gallery photos:", page)


def thumbs():
    """Make 600px copies (images/thumbs/) for the project tiles on both homepages."""
    want = set(re.findall(r'images/thumbs/([^"\'\s)]+)', open("index_classic.html").read()))
    src = {os.path.basename(m): m for m in re.findall(r"img: '(images/[^']+)'", open("index.html").read())}
    want |= set(src)
    missing = [n for n in sorted(want) if not os.path.exists("images/thumbs/" + n) and os.path.exists(src.get(n, "images/" + n))]
    if not missing:
        return
    try:
        from PIL import Image, ImageOps
    except ImportError:
        print("thumbs: install Pillow to create", ", ".join(missing))
        return
    os.makedirs("images/thumbs", exist_ok=True)
    for n in missing:
        im = ImageOps.exif_transpose(Image.open(src.get(n, "images/" + n))).convert("RGB")
        if im.width > 600:
            im = im.resize((600, round(im.height * 600 / im.width)), Image.LANCZOS)
        im.save("images/thumbs/" + n, "JPEG", quality=78, optimize=True, progressive=True)
        print("thumb", n)


def main():
    paper_pages()
    thumbs()
    gallery_photos()
    short_links()
    pages = ["index_classic.html", "404.html"] + sorted(glob.glob("pages/*.html")) + sorted(glob.glob("pages/papers/*.html"))
    for page in pages:
        s = open(page).read()
        new = stamp(page, "footer", stamp(page, "header", s))
        if new != s:
            open(page, "w").write(new)
            print("updated", page)
    sitemap()
    # refresh what the chat bot knows (page text, CV, papers, newsletter)
    subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "build-chat-knowledge.py")], check=False)


if __name__ == "__main__":
    main()
