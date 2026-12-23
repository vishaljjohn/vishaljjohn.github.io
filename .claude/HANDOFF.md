# Handoff: vishaljohn.com and Vishal's projects

Last updated Dec 23, 2026. Read this and `.claude/CLAUDE.md` before doing anything. This repo is public, so this file holds no secrets or private contact details.

## 1. Who you're working for

- **Vishal John**, third-year (M3) medical student at the University of Louisville School of Medicine (M.D. expected May 2028). University of Michigan undergrad.
- **How he likes answers:** direct, with a **TLDR at the top and bottom**. Tailor explanations to a med student.
- **He wants to be hands-off.** Do the GitHub and Cloudflare work yourself; only ask him for things only he can do (logging into an account, confirming facts).
- **Standing request:** "find and fix any and all bugs, then push and commit." When a change is done and checked, **commit and push to `main` AND the working branch** (Vishal wants to see it live right away; it can be reverted).
- **Every change must work on phones (320px and 375px: no sideways scroll, readable, tappable) and on desktop**, with the desktop look unchanged. Put phone-only fixes in `@media (max-width: …)`.
- Never put model names in commits or code. Commit messages end with the Co-Authored-By / Claude-Session lines the harness gives you.

## 2. Repositories

| Repo | Local path | Notes |
|---|---|---|
| `vishaljjohn/vishaljjohn.github.io` | `/home/user/vishaljjohn.github.io` | The website (GitHub Pages; push to `main` deploys in ~1 min). Working branch so far: `claude/gallant-ptolemy-6wzm13`. |
| `vishaljjohn/block-sim` | `/home/user/block-sim` | "Test Simulator" (board-style practice exams from PDFs). **Has its own strict CLAUDE.md**: no real question content, never commit `/private-test` or PDFs, no NBME/USMLE names, ship to `beta` branch first, run lint+test+build+e2e before every commit. |
| `vishaljjohn/ankimedref` | `/home/user/ankimedref` | AnkiMedRef Anki add-on (AnkiWeb code 122836299), co-built with classmate Agboade Sobowale. Commit as `Claude <noreply@anthropic.com>`. Two older commits show "Unverified" on GitHub: Vishal said **leave them**; never rewrite or force-push. |
| `vishaljjohn/QBank2Anki` (public) | `/home/user/QBank2Anki` | Chrome extension for most qbanks incl. UWorld (Anki count button, hover preview with Sketchy images, suspend/unsuspend/move deck). Made public Dec 7, 2026 as a single orphan commit, MIT. The copy-protection/Qbankly code stays in the repo, but **public descriptions (README, manifest, site, CV, chat) never mention QBankly or the copy tools**. Personal FM_*.txt ID lists are not committed. |

## 3. The website at a glance

`.claude/CLAUDE.md` is the map of where everything lives (CV, publications, shared CSS/JS, partials + `tools/build.py`, share images, White Flag page, daily jobs). Key systems:

### Chat bot (two front ends, one backend)
- **Backend:** `cloudflare-worker.js` → Cloudflare Worker `vishal-chat` (`https://vishal-chat.vishaljjohn.workers.dev`), config `wrangler.toml` (KV `VISITS`, AI binding, secret `ASK_LOG_KEY`). Model `@cf/meta/llama-3.3-70b-instruct-fp8-fast`, temperature 0.5.
  - `SYSTEM_PROMPT` = voice rules + core facts. `FEWSHOT` = example answers that teach tone (funny, short, lowercase, no emojis) and honesty (dodge favorites/specialty/scores; don't pad thin facts).
  - **Site knowledge (retrieval):** for each question the Worker downloads `https://www.vishaljohn.com/assets/chat-knowledge.json` (cached 30 min), keyword-scores passages (with a small synonym map), and appends the top ~7 to the prompt. Rebuild that file with `python3 tools/build-chat-knowledge.py` (also run by `tools/build.py` and the daily refresh job). Sources: CV, papers + citation counts, presentations, Medium posts (longer excerpts once the daily job runs `fetch-medium.py`), and every page's text.
  - **Safety replies never depend on the AI:** crisis words → fixed 988 message; emergency symptoms → fixed 911 message (`CRISIS_RE` / `EMERGENCY_RE`, duplicated in `assets/chat-fun.js`).
  - Answer cache (1 day) is keyed by prompt version + knowledge version, so prompt or knowledge changes take effect immediately.
  - Abuse protection: chat POSTs need an allowed Origin (no Origin = 403); 20 messages/minute per IP (in-memory, no KV cost); prompt-extraction attempts (`INJECTION_RE`, case-sensitive `JAILBREAK_NAME_RE`) and keyboard-mash spam get canned replies without calling the AI; replies that echo the instructions are swapped out (`leaksPrompt`, also checked on the first ~80 streamed characters); history only accepts `user`/`assistant` turns.
  - Example answers (`FEWSHOT`) are folded into the system prompt as labeled samples (`EXAMPLES`), not chat turns, so the model never treats them as this visitor's messages.
  - Budget: each AI answer is ~4,700 input tokens (~125 neurons); the Workers AI free plan (10,000 neurons/day) covers roughly 70-75 uncached answers a day, after which the chat falls back to its offline answers until the daily reset.
  - Other endpoints: `/guestbook` (+ moderate/delete), `/contact` (backup inbox for the contact form; read at `pages/contact.html?admin`), `/count` (visitor counter), `/scores` (immune game), `/questions` (log of asked questions; needs the admin key).
- **Deploying the Worker (do it yourself):** the cloud environment holds an "Edit Cloudflare Workers" API token for api.cloudflare.com, injected by the proxy:
  ```bash
  CLOUDFLARE_API_TOKEN=proxy-injected CLOUDFLARE_ACCOUNT_ID=a161b61106c4004546ce870d02fcd1b9 npx -y wrangler@3 deploy
  ```
  Then verify: `/guestbook` returns `"api":3`, and a POST of `{"message":"hi","history":[]}` (Origin `https://www.vishaljohn.com`) gets a real reply. The GitHub Action `deploy-worker.yml` only works if a `CLOUDFLARE_API_TOKEN` repo secret is added (it isn't; it skips).
- **Front ends:**
  - `assets/chat-widget.js`: site-wide bubble on every page. Streams replies, suggestion chips that follow the topic then the page, page-specific greetings, conversation saved in sessionStorage across pages, "new chat" button, dark mode, `role=log`, Escape closes and returns focus.
  - `index.html`: homepage "video call" chat (ringing screen → intro → chat; goodbye screen with jokes/riddles).
  - `assets/chat-fun.js`: instant offline replies shared by both (jokes, balloon animals drawn as SVG, fun facts, coffee-order puns, hibachi, surprise me, safety replies) + chip and greeting helpers + `VJFun.kb()`, the ONE offline-answer list both chats fall back to when the AI is down (specific topics first). `tools/tests/chat-offline-test.js` checks every chip question against it.
  - Workers AI can stream a number token as `response: 2018` (no leading space); the Worker forwards `choices[0].delta.content` instead. Don't revert to `ob.response`.

### CV
- Data: `assets/cv.json` (+ `publications.json`, `presentations.json`). Rendered on `pages/about.html`.
- PDF: `./tools/build-cv-pdf.sh` prints `tools/cv-print.html`, a traditional letter-size CV (bundled Source Serif 4 fonts in `tools/cv-fonts/`, page footer "Vishal John · Curriculum Vitae / Page X of Y", PDF metadata via optional `pypdf`). Works on macOS or Linux (finds Chrome/Chromium). Rebuild after ANY CV, paper or presentation change and commit `assets/VishalJohnCV.pdf` + `assets/cv.json` (the script stamps the "updated" date).
- Citations sort newest-first by real date (month/day), on the CV, About page and Publications page. CV presentations use "Last FI" author style like the papers.

### White Flag page (Owensboro, KY)
- `owensborowhiteflag.html` is GENERATED by `tools/build-whiteflag.py` + `tools/whiteflag-template.html`. Never rename or move it (a printed QR code points to it; `/whiteflag` is a short link). Never add or change phone numbers/addresses/hours without a source from Vishal. English + Spanish, WCAG 2.2 AA + AAA contrast/tap size, offline service worker.

### Daily/yearly automation
- `refresh-data.yml` (daily): Medium posts, OpenAlex citation counts, chat knowledge rebuild; commits if changed.
- `find-new-papers.yml` (Dec 15 yearly): opens an issue if OpenAlex lists a paper not in the JSON files.

## 4. Testing (scripts live in `tools/tests/`, see its README)

Before pushing anything non-trivial: `checklist.js` (32/32), `smoke.js` (ALL CLEAN), `axe.js` (silent), `worker-test.mjs` (all PASS), plus eslint, and a visual screenshot check at 320 / 375 / 1280. For chat changes also run `chat-widget-test.js`, `axe-chat.js`, and `ask-live-bot.sh` against the live bot after deploying.

## 5. Recent work (Nov 2026, newest first)

- Dec 1 (sweep 2): galleries keyboard-operable (front photo is a button, focus stays in the lightbox, auto-spin stops for good once used / pauses on hover+focus, WCAG 2.2.2); flipbook arrow keys only act while the book is on screen (not Alt+Left, chat, lightbox); safety replies skip clearly educational questions with no personal wording (`educationalOnly` in Worker + chat-fun.js); guestbook no longer sends duplicate note ids.
- Dec 1: contact form rebuilt: the page posts only to the Worker (`/contact`), which saves every message to the inbox and forwards ones that pass bot checks (honeypot, signed one-time challenge >=3 s old, small proof-of-work, spam words/links, 3/min + 10/day per IP) to Formspree server-side. Held messages show a tag in `contact.html?admin`. FOUND: Formspree has reCAPTCHA on, so it rejects AJAX/server posts with 403 ("set a custom key or reCAPTCHA must be disabled"); emails won't arrive until Vishal turns reCAPTCHA off in Formspree and sets the target email. Read the inbox via the KV API (namespace in wrangler.toml) to check `e` (email status). Skip-to-content link + main landmark added on all classic pages (site.js).
- Dec 3: new logo = stethoscope "VJ" mark (earpieces+tubing = V, tubing hooking up to the chest piece = J). Inline SVG `.vj-mark` in `tools/partials/header.html` (ring color `.vj-mark-c` in site.css), homepage `.logo` + bottom `.wm`, chat avatar in chat-widget.js; `assets/favicon.svg` and `assets/icons/*.png` redrawn. Vishal picked it from 6 options.
- Dec 1: site-wide translate button (`assets/translate.js`, 14 languages via Google Translate's translate.goog proxy; chat Worker allows that origin and replies in the visitor's language). Bug fixes: streamed-reply parsing in the Worker, bad JSON bodies, homepage 429 reply, menu Escape focus.
- Nov 29–30: bug sweep (valid HTML on all pages, paper SEO descriptions, classic homepage title), dead CSS/unused files removed, chat abuse protection (prompt-extraction refusal, spam, Origin required, 20 msgs/min, forged history ignored, examples folded into the system prompt), suggestion chips skip the question just asked. Verified end to end on the live site.
- Chat bot can answer from the whole site + newsletter + citation counts (knowledge retrieval); stricter honesty rules; honors list fixed to match the CV; sitemap dates refreshed.
- CV edits from Vishal: Malayalam "(fluent comprehension, conversational speaking)", Spanish conversational; Center for Japanese Studies Scholarship = Jun 2018; BLS Provider (AHA, Jun 2026 – Jun 2028); AnkiMedRef dated May 2026 with add-on code; AnkiMedRef note says "Built with a classmate" (name removed from CV only, still named on Coding Projects page and in the chat facts); UWorld2Anki = one bullet: improved an existing extension, hover previews of matching cards including Sketchy images.
- New Software & Tools section on the CV (dates from GitHub repo creation).
- CV PDF redesigned as a real CV (was a printout of the web page).
- Chat: safety replies, no made-up preferences/specialty/numbers, topic-aware chips, page greetings, funnier copy, saved conversations, dark mode, accessibility fixes.
- Fixed: project prev/next links overflowing at 320px; chat greeting race; contact-form backup inbox is now live.
- White Flag page: accessibility upgrade, St. Benedict's day shelter hours/phone updated, header bar removed, QR code made for slides.
- Homepage goodbye screen: bigger "tap/click anywhere to skip" pill and joke text. About photo auto-flips on desktop too.

### Tool usage stats (Dec 7, 2026)
- AnkiMedRef also has a v1.0 release (`.ankiaddon` + `med_terms.db.zip`). Tip jar (Ko-fi `vishaljjohn`): buttons on the AnkiMedRef, Anki Face Control and QBank2Anki cards (`data-tip`); Test Simulator also has one on its card, plus "Buy me a coffee" in the app footer (never on test/review/redo screens), and never on the White Flag page. All 4 tool repos have `.github/FUNDING.yml`. Clicks count as event `tip`.
- AnkiFaceControl and QBank2Anki have GitHub Releases (v1.0, Dec 7, 2026), made by each repo's `.github/workflows/release.yml` (this session can't create releases or push tags, but can start the workflow: `gh api -X POST repos/vishaljjohn/<repo>/actions/workflows/release.yml/dispatches -f ref=main -f 'inputs[version]=v1.1'`). Release zip download counts are the real "downloads" shown on the site/CV (`release_downloads`, threshold 10).
- Clicks on tool links (`data-track` on `pages/codingprojects.html`) and White Flag visits, Directions and Call taps send an anonymous `sendBeacon` to the Worker's `POST /hit?k=<event>` (allowed events in `HIT_KEYS`, allowed origins only, one count per IP+event per 30 min, no IPs stored). Totals and per-month counts live in KV key `toolstats`; `GET /stats` returns them.
- `tools/fetch-tool-stats.py` (daily in refresh-data.yml) writes `assets/tool-stats.json`: GitHub stars/forks, site counts, and, if the `TRAFFIC_TOKEN` Actions secret exists (Vishal made the token Dec 7, 2026; he still has to save it as the secret), GitHub unique views/clones accumulated in `assets/tool-traffic.json` (GitHub keeps only 14 days).
- Past a threshold (25 site uses, 5 stars; GitHub clones are stored but NOT shown, since most are bots/CI/Claude sessions) the script sets a `label` per tool: the Coding Projects page shows it under the tool name, and it is written as `"note": "Usage: …"` on the tool's entry in `assets/cv.json` (numbers rounded down, e.g. "1,200+"). When that changes, the daily job rebuilds the CV PDF and chat knowledge, so the site, CV and bot update themselves. Don't hand-edit those notes.

### Music widget (rewritten Dec 23, 2026)
All in `cloudflare-worker.js`; shown on `index.html` and `index_classic.html`.
- **Source: Vishal's Spotify**, his own app, PKCE (no client secret). Connect or reconnect at `https://vishal-chat.vishaljjohn.workers.dev/spotify/connect` with the guestbook admin key. Scopes: `user-read-currently-playing user-read-recently-played user-top-read playlist-modify-private` (`SP_SCOPES`; a new scope needs a reconnect). Code never deletes the sign-in; one Spotify refuses is skipped for 5 minutes (in memory).
- **ListenBrainz is ONLY a backup** for when Spotify isn't connected or the sign-in was refused. Never mix the two. A passing Spotify error shows the last list from KV instead.
- `GET /music?limit=N`: now playing + recent songs + today's stats, in Last.fm's old JSON shape. The Worker always builds 10 songs, caches them 15 s and cuts to N.
- `GET /music/top`: top songs/artists + stats, cached 6 h (15 min while BPMs are missing). When its shape changes, bump the cache key (`top/v13`) in the Worker and the matching `?v=13` in `index_classic.html` (`index.html` sends no `?v=`).
- `GET /music/preview`: a fresh 30-s Deezer sample (links expire). `assets/sp-preview.js` falls back to Apple.
- `GET /music/search` + `POST /recs`: visitors pick a song and it goes straight into one private playlist. Who sent it is private: log at `pages/guestbook.html?admin` (`/recs`, `/recs/moderate`).
- **BPM**: ReccoBeats by Spotify ID, then Deezer (ISRC, then title + artist). Unknown songs are asked again after 14 days, new releases after 3.
- **KV keys**: `sp_auth` (sign-in), `sp_pkce:*` (10 min), `music_last` (backup list), `bpm`, `sp_af` (written once), `recs`, `recs_playlist`.
- **Budgets (free plan)**: 1,000 KV writes a day for the whole Worker. `music_last`: one write per newly finished song, at most every 5 min; `sp_auth`: about 24 a day; `bpm`: only when new answers arrive. 50 outside requests per call: Deezer is capped at 20 (samples) + 10 (BPM) in `/music`, 20 + 12 in `/music/top`.
- `refresh-data.yml` opens one "Music widget:" issue if the newest song is 5+ days old. Vishal declined more music alerts.
- **Removed on purpose, don't bring back**: title word, explicit %, song length, day-one fan, decades, deep cuts, singles vs album, BPM-coverage notes, device, Up next, profile link.

### Galleries
`assets/gallery.js` + `assets/gallery.css` turn every `.spin-gallery` into the 3D carousel (arrows, counter, thumbnails, swipe, keys, slideshow, lightbox). Don't add native lazy loading (`loading="lazy"`) to its photos. Cards use small copies in `images/gallery/` made by `tools/build.py`; `data-full` is the original, opened when enlarged.

### Design choices Vishal declined (Dec 14, 2026): don't propose again
CV/Projects nav items; a link bar on the call screen; a medicine-first tagline or tile order; moving the publications photo; an Email row on Contact; narrower prose; moving the desktop floating buttons.

## 6. Open items

Waiting on Vishal:
- (Dec 3: neither the old UWorld2Anki repo nor the UWorld copy-unlocker repo shows up on GitHub any more.) If QBank2Anki goes on GitHub, keep it private or leave the copy-unlock code out, then add the link on the Coding Projects page.
- Confirm the St. Benedict's Men's Shelter number (still 270-541-1003 on the White Flag page).
- Native-speaker review of the White Flag page's Spanish.
- Formspree form `mbjvgonb`: fixed Dec 3 (reCAPTCHA off, Gmail target); a test from the Worker returned "sent".
- Dec 5: emails still not arriving. Cause: Formspree's Formshield filter (always on and not adjustable on the free plan) flags the Worker-forwarded messages as spam. It still returns ok:true to the Worker, so no email is sent. Target email verified, notifications on, quota fine. Vishal chose to STAY on Formspree and rescue real messages from its Spam tab by hand (all messages are also in `contact.html?admin`). Do NOT turn on Formspree reCAPTCHA: the Worker can't solve it, so every send would fail. Resend (resend.com, free, no domain needed) was offered as an alternative if he changes his mind.
- Decide whether to name Agboade on the Coding Projects page / chat (currently named; CV says "a classmate").

Older to-dos to verify before acting:
- Rename "Block Sim" to "Test Simulator" on GitHub (the site already says Test Simulator; the repo is still `block-sim`, and `/block-sim` URLs must keep working).

Ideas Vishal asked about (Nov 29): improving site/CV content and getting a Google knowledge panel. The homepage already has Person schema with `sameAs` links (LinkedIn, GitHub, Scholar, ResearchGate, Medium). Possible next steps: add the Amazon book page, AnkiWeb and ORCID to `sameAs`, add Book schema for "The Brave Little Immune Team", verify the site in Google Search Console and submit the sitemap, and claim the panel if one appears.

## 7. Gotchas
- Google Translate copy (translate.goog), learned Dec 3: Google pins a ~56px bar on top and gives `<body>` an inline `margin-top`; `translate.js` mirrors its height into `--vj-gt` + `html.vj-gt`, and the homepage/lightboxes/chat use that to stay below it. Google shows a scary "can't support this form" dialog whenever a text box OR a submit-type button gets focus, so every non-form `<button>` must have `type="button"` (JS-created ones too) and the chat must not auto-focus its text box there. Typing on the translated copy is effectively blocked; contact/guestbook show a `.gt-note` pointing to the original page. Google does NOT translate text the chat adds later (widget and homepage chat stay English; only the AI replies come back in the visitor's language). The environment allows www-vishaljohn-com.translate.goog for testing.

- GitHub access: the built-in GitHub MCP tools may be retired; use `gh api` REST calls (GraphQL-based `gh pr`/`gh issue` porcelain is refused). Workflow runs: `gh api repos/vishaljjohn/vishaljjohn.github.io/actions/runs`.
- The Cloudflare deploy token is saved on the cloud ENVIRONMENT, not the repo. A new session must use the same environment or Worker deploys fail with 401/403; if so, ask Vishal for a new "Edit Cloudflare Workers" token via `request_credential` (never in chat).

- Validate HTML with html-validate (`npm install --prefix /tmp/hv html-validate@8`). Its `tel-non-breaking` hits on the White Flag page are false alarms: those numbers have `white-space: nowrap` in CSS.

- The sandbox can't reach Medium, cdnjs and some CDNs (proxy 403); that's expected. The daily GitHub job fetches Medium.
- The homepage starts with a "ringing" screen; tests set `sessionStorage.vj_answered = '1'` to skip it.
- Shared header/footer come from `tools/partials/` via `python3 tools/build.py` (also regenerates paper pages, short links, sitemap, chat knowledge). Don't hand-edit them per page.
- The guestbook/contact admin key lives only in Vishal's browser (localStorage), never in the repo.
- Llama sometimes still picks a "favorite" project when asked; facts stay accurate. Lower temperature or add few-shot examples if it drifts.
- Dec 6: White Flag page can be installed as a phone app. `owensborowhiteflag.webmanifest` (scope `/owensborowhiteflag`, short name "White Flag", white flag icons in `assets/owensboro/icon-*.png`). The "Add to phone" button in the hero uses Chrome/Edge's install prompt when available, otherwise shows step-by-step help for iPhone (Share, Add to Home Screen), Android or computer, in English and Spanish. Hidden when already opened as an app. Service worker cache bumped to owb-v2.
- Dec 6: CV rule from Vishal: the CV must always stay professional (it's for jobs and residency). Keep casual voice to the website pages and chat; never rewrite CV bullets in a casual voice. Every dated CV section is newest first (`tools/tests/cv-order-test.js`). The Oncology Interest Group role ended May 2026, so the site and bot say "co-led".

### White Flag resource check (Dec 6, 2026)
Web check of all 35 listings (search snippets only; official sites/Facebook were unreachable from the sandbox). 21 matched directories. 14 conflicted with older online listings, but Vishal's data (Nov 24, 2026, first-hand) is newer, so he chose to KEEP them as is. Do not swap in these online numbers without a fresh source: St. Gerard (online 270-244-0522), St. Benedict's day shelter 270-216-5910 (not online), CrossRoads (online shelter line 270-852-6557), My Sister's Keeper (online 270-231-5686), Health Dept (online 1600 Breckenridge, 686-7744), Audubon glasses/clinic (online 1700 W. 5th, 686-1600), Welcome House phone, New Beginnings office 926-7273 vs 7278, St. Benedict's Men's "24 hours" (May 2026 article: check-in 7–10 PM), New Life meal time, Salvation Army street number (215 S. Ewing Rd.). The page's "call ahead" note covers these.
