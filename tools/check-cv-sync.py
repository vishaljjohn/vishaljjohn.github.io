#!/usr/bin/env python3
"""Checks that the CV PDF says the same as the CV on the About page.
Both come from assets/cv.json (+ publications.json / presentations.json), but the PDF only changes when it is rebuilt.
Run: python3 tools/check-cv-sync.py
Exit codes: 0 = in sync, 1 = the PDF is out of date (run ./tools/build-cv-pdf.sh), 2 = couldn't read the PDF."""
import json, os, re, subprocess, sys

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
PDF = "assets/VishalJohnCV.pdf"


def pdf_text():
    try:
        from pypdf import PdfReader
        return "".join(p.extract_text() for p in PdfReader(PDF).pages)
    except ImportError:
        return subprocess.run(["pdftotext", "-raw", PDF, "-"], capture_output=True, text=True, check=True).stdout


def norm(s):   # letters and digits only, so line breaks, hyphenation and **bold** don't matter
    return re.sub(r"[\W_]+", "", s.replace("†", "")).lower()


def without_page_footers(s):   # "Vishal John · Curriculum Vitae  Page 2 of 5" can land in the middle of an entry
    return re.sub(r"Vishal John\s*·\s*Curriculum Vitae\s*(Page \d+ of \d+)?|Page \d+ of \d+", "", s)


def rows(name):
    d = json.load(open("assets/" + name))
    return d if isinstance(d, list) else next(v for v in d.values() if isinstance(v, list))


try:
    have = norm(without_page_footers(pdf_text()))
except Exception as e:
    print("can't read the PDF:", e)
    sys.exit(2)
want = []
for s in json.load(open("assets/cv.json"))["sections"]:
    if s.get("hidden"):
        continue
    want.append(s["title"])
    for it in s.get("items", []):
        if not it.get("hidden"):
            want += [it[k] for k in ("title", "org", "location", "dates", "note", "text", "label") if it.get(k)] + it.get("bullets", [])
    if s.get("source"):
        want += [r["title"] for r in rows(s["source"] + ".json") if not r.get("hidden")]
missing = [w for w in want if norm(w) not in have]
for w in missing:
    print("NOT IN PDF:", w[:140])
print("CV PDF is out of date: run ./tools/build-cv-pdf.sh" if missing else "CV page and PDF match (%d lines checked)" % len(want))
sys.exit(1 if missing else 0)
