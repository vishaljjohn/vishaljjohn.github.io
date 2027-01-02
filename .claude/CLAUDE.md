# vishaljohn.com

**Working style: always follow `.claude/working-style.md`** (token-saving: orchestrate and delegate to Haiku/Sonnet/Opus subagents by tier, brief them like contractors, read narrowly, be hands-off). Vishal wants this for everything he builds with Claude.

Static site on GitHub Pages; pushing to `main` deploys in about a minute.

**New session? Read `.claude/HANDOFF.md` first** (who Vishal is, how he works, every system, recent work, open items). Tests live in `tools/tests/` (see its README).

## Always
- Every change must work on phones (check 375px and 320px wide: no sideways scrolling, readable text, tappable buttons, nav works) **and leave the desktop look unchanged**. Put phone-only fixes inside `@media (max-width: …)` rules so desktop styles are untouched.
- When a change is done and checked, commit and push it straight to `main` (Vishal wants to see it live; it can be reverted later). Also push the working branch.

## Where things live
- CV: `assets/cv.json` (rendered on `pages/about.html`). Rebuild the PDF with `./tools/build-cv-pdf.sh` after any CV, publication, or presentation change; it prints `tools/cv-print.html` (a traditional letter-size CV layout with bundled Source Serif 4 fonts in `tools/cv-fonts/`), not the web page.
- **Keep the CV and About page in sync (Vishal asked for this, Jan 2 2027).** The CV on `pages/about.html` and the PDF share `assets/cv.json`; `python3 tools/check-cv-sync.py` proves the PDF is current. The bio paragraphs at the top of `pages/about.html`, the project pages, `assets/chat-fun.js` and the facts in `SYSTEM_PROMPT` are written by hand, so after any CV change, check their titles, dates and facts against the CV and update them in the same commit.
- Publications: `assets/publications.json`. Presentations: `assets/presentations.json`. Both feed the Publications page and the CV.
- Translate button: `assets/translate.js` (loaded next to `theme.js` on every page, and on the homepage top bar) opens the page through Google Translate (`www-vishaljohn-com.translate.goog`); that origin is allowed in the Worker, and the bot answers in the visitor's language. The White Flag page keeps its own hand-made Spanish and doesn't load it.
- Shared styles: `assets/site.css` (loaded after each page's inline styles). Shared scripts: `assets/site.js`, `assets/theme.js`, `assets/gallery.js`, `assets/chat-widget.js`.
- Chat backend: `cloudflare-worker.js` runs on Cloudflare (Worker `vishal-chat`, config in `wrangler.toml`). After changing it, deploy it yourself (Vishal wants to be hands-off): the cloud environment holds an "Edit Cloudflare Workers" token for api.cloudflare.com (injected by the proxy), so run `CLOUDFLARE_API_TOKEN=proxy-injected CLOUDFLARE_ACCOUNT_ID=a161b61106c4004546ce870d02fcd1b9 npx -y wrangler@3 deploy`, then check `/guestbook` returns `"api":3` and a chat POST (`{"message":"hi","history":[]}`) gets a real reply. `.github/workflows/deploy-worker.yml` would also auto-deploy on push to `main` if a `CLOUDFLARE_API_TOKEN` repository secret were ever added (it isn't; it skips with a warning).
- Chat knowledge: the Worker searches `assets/chat-knowledge.json` (passages from every page, the CV, papers with citation counts, presentations and Medium posts) for each question, downloading it from the live site, so content changes reach the bot without redeploying. It is rebuilt by `python3 tools/build-chat-knowledge.py` (also run by `tools/build.py` and the daily refresh-data job); run it after editing any page or data file. Core facts and voice rules stay in `SYSTEM_PROMPT` in `cloudflare-worker.js`.
- Music widget (Spotify via the Worker, both homepages): read "Music widget" in `.claude/HANDOFF.md` before changing it, including the stats Vishal removed on purpose.
- Guestbook: `pages/guestbook.html`, stored by the Worker's `/guestbook` endpoints; moderate at `pages/guestbook.html?admin` (see `DEPLOY_CHAT_AI.md`).
- Shared header/footer: edit `tools/partials/`, then run `python3 tools/build.py` (also regenerates paper pages, short links and the sitemap). Base layout CSS is `assets/base.css`.
- Project tiles on both homepages use 600px copies in `images/thumbs/`; `tools/build.py` creates missing ones.
- Share images: `python3 tools/build-share-images.py` after adding a page or paper.
- Owensboro White Flag page: `owensborowhiteflag.html` at the site root (a printed QR code points to this exact URL, so never rename or move it; `/whiteflag` is a short link). It is GENERATED: edit `tools/build-whiteflag.py` (all English + Spanish text and the resource list) or `tools/whiteflag-template.html` (layout, CSS, JS), then run `python3 tools/build-whiteflag.py`. Resource phones/addresses/hours came from Vishal (checked Nov 24, 2026); never add or change them without a source. `owensborowhiteflag-sw.js` is its offline helper (scope `/owensborowhiteflag` only).
- Daily job `.github/workflows/refresh-data.yml` refreshes `assets/medium.json` and `assets/citations.json`. Once a year (Dec 15), `.github/workflows/find-new-papers.yml` runs `tools/find-new-papers.py`, which opens a GitHub issue when OpenAlex lists a paper by Vishal that isn't in `publications.json` or `presentations.json` (not-his DOIs go in the `ignore` list in `assets/new-papers.json`). Vishal asked for yearly, not daily.
