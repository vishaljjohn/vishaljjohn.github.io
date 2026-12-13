#!/bin/bash
# Rebuilds assets/VishalJohnCV.pdf from assets/cv.json (+ publications/presentations),
# using the print layout in tools/cv-print.html (a real CV, not a copy of the web page).
# Usage: ./tools/build-cv-pdf.sh   (needs Chrome/Chromium and python3)
set -euo pipefail
cd "$(dirname "$0")/.."

# stamp today's date as the CV's "Last updated" (shown on the page and in the PDF)
python3 - <<'PY'
import json, datetime
f = "assets/cv.json"
cv = json.load(open(f))
cv["updated"] = datetime.date.today().isoformat()
open(f, "w").write(json.dumps(cv, indent=2, ensure_ascii=False) + "\n")
PY

PORT=8799
CHROME="${CHROME:-}"
if [ -z "$CHROME" ]; then
  for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
           /opt/pw-browsers/chromium-*/chrome-linux*/chrome \
           "$(command -v google-chrome || true)" "$(command -v chromium || true)" "$(command -v chromium-browser || true)"; do
    if [ -n "$c" ] && [ -x "$c" ]; then CHROME="$c"; break; fi
  done
fi
[ -n "$CHROME" ] || { echo "Chrome/Chromium not found (set CHROME=/path/to/chrome)"; exit 1; }

python3 -m http.server --bind 127.0.0.1 "$PORT" >/dev/null 2>&1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT
sleep 1

"$CHROME" --headless=new --no-sandbox --disable-gpu --no-pdf-header-footer --run-all-compositor-stages-before-draw \
  --virtual-time-budget=8000 \
  --print-to-pdf="assets/VishalJohnCV.pdf" \
  "http://127.0.0.1:$PORT/tools/cv-print.html" 2>/dev/null

# tidy the PDF's document info (optional: needs `pip install pypdf`)
python3 - <<'PY' || true
try:
    from pypdf import PdfReader, PdfWriter
except ImportError:
    raise SystemExit(0)
import json
cv = json.load(open("assets/cv.json"))
w = PdfWriter(clone_from=PdfReader("assets/VishalJohnCV.pdf"))
w.add_metadata({"/Title": cv["name"] + " - Curriculum Vitae", "/Author": cv["name"],
                "/Subject": "Curriculum Vitae", "/Creator": "vishaljohn.com", "/Producer": "vishaljohn.com"})
w.write("assets/VishalJohnCV.pdf")
PY
echo "Wrote assets/VishalJohnCV.pdf"
