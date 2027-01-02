# Site tests

Run from the repo root with a local server on port 8765:

```bash
python3 -m http.server 8765 >/dev/null 2>&1 &
```

Playwright is preinstalled in Claude cloud sessions (`require('playwright')` works anywhere).
The accessibility scripts need axe-core once per machine:

```bash
npm install --prefix /tmp/axe axe-core@4
```

| Script | What it checks |
|---|---|
| `node tools/tests/checklist.js` | 32 site rules (nav, phones, thumbnails, project notes…). Expect `32 / 32 passed`. |
| `node tools/tests/smoke.js` | Every page at 320px and 1280px: menu, dark mode, chat, JS errors, sideways scroll. Expect `ALL CLEAN`. |
| `node tools/tests/crawl.js` | Every page at phone/desktop widths: overflow, wide elements, broken images, internal links. Lines ending `{"ow":0,"wide":[],"broken":[]}` are clean; `ERR_TUNNEL` lines are blocked CDNs in the sandbox, not bugs. |
| `node tools/tests/axe.js` | axe-core accessibility scan of every page, light and dark. Prints nothing when clean. |
| `node tools/tests/axe-chat.js` | axe scan of the open chat widget, light and dark. Expect `clean`. |
| `node tools/tests/chat-widget-test.js` | Site chat widget at 320/375/1280: jokes, chips, fallback, saved chat across pages, new chat, focus. |
| `node tools/tests/homepage-chat-test.js` | Homepage video-call chat: fun replies and chips. |
| `node tools/tests/worker-test.mjs` | 179 unit tests of `cloudflare-worker.js` (guestbook, contact inbox, keys, origins, streaming, Spotify sign-in, music, BPM, KV write budget) with a fake KV and clock. Expect 179 `PASS` (about 20 s). |
| `node tools/tests/cv-order-test.js` | Every dated CV section is newest first (ongoing first, then by end date). Run after editing `assets/cv.json`. |
| `python3 tools/check-cv-sync.py` | The CV PDF says everything the CV on the About page says. Run after any CV, publication or presentation edit (the daily job runs it too and rebuilds a stale PDF). |
| `node tools/tests/chat-offline-test.js` | Every suggested chat question (chip) gets the right answer with the AI down (fun reply or the offline answers in `chat-fun.js`), and their links exist. Add an expectation when you add a chip. |
| `bash tools/tests/ask-live-bot.sh` | Asks the LIVE chat bot questions read from stdin (one per line) and prints answers. |

Lint: `eslint.config.mjs` is the config used for all site JavaScript (copy scripts into a `src/` folder next to it, `npx eslint src`).
