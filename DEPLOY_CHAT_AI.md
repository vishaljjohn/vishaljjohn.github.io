# AI chat backend — update and deploy guide

The site runs on GitHub Pages, which only serves static files, so the chat AI lives in a
**Cloudflare Worker** called `vishal-chat` (free tier). The code is `cloudflare-worker.js`
in this repo (config in `wrangler.toml`). **Pushing to GitHub does not update it**: deploy it
with Wrangler (step 2 below). Claude does this itself from a cloud session.

If the Worker is unreachable, the chat silently falls back to the built-in keyword answers in
`index.html` and `assets/chat-widget.js`, so it never looks broken.

**Cost:** Cloudflare's free plan includes 10,000 "Neurons"/day of Workers AI, which resets
daily; plenty for a personal site, no credit card needed.

---

## 1. Open the Worker
https://dash.cloudflare.com → **Compute (Workers)** → **Workers & Pages** → `vishal-chat`.

## 2. Deploy new code
From the repo root, with an "Edit Cloudflare Workers" API token (the cloud environment injects it):
```bash
CLOUDFLARE_API_TOKEN=proxy-injected CLOUDFLARE_ACCOUNT_ID=a161b61106c4004546ce870d02fcd1b9 npx -y wrangler@3 deploy
```
Then check `https://vishal-chat.vishaljjohn.workers.dev/guestbook` returns `"api":3`.

Fallback without Wrangler: in the Worker click **Edit code**, replace everything with the contents of
`cloudflare-worker.js`, and click **Deploy**.

The chat also searches `assets/chat-knowledge.json` (built by `python3 tools/build-chat-knowledge.py`),
which it downloads from the live site, so page and CV changes reach the bot without a redeploy.

## 3. Bindings and secrets (one-time; check they exist)
Worker → **Settings** → **Bindings** / **Variables and Secrets**:

| Name | Type | What it's for |
|---|---|---|
| `AI` | Workers AI binding | Runs the model |
| `VISITS` | KV namespace binding | Visitor counter, question log, the game's top 10, and the guestbook |
| `ASK_LOG_KEY` | Secret (text) | Password for viewing the question log and moderating the guestbook |

Without `ASK_LOG_KEY`, the question log is simply turned off. Don't reuse the old key that
used to be written in this repo.

## 4. View what visitors ask
```
https://vishal-chat.vishaljjohn.workers.dev/questions?key=YOUR_ASK_LOG_KEY
```
Add `&unanswered=1` to see only questions the AI couldn't answer, or `&clear=1` to empty
the log. Like the guestbook and contact inbox, 10 wrong keys from one address lock that
address out for 15 minutes.

---

## How it behaves
- Answers only questions about Vishal, using the facts in `SYSTEM_PROMPT`; it won't invent
  facts, give medical advice, or use emojis.
- Only answers requests from `vishaljohn.com` / `www.vishaljohn.com` (see `ALLOWED_ORIGINS`),
  so it won't respond from a local preview.
- Repeated first questions are cached for a day, so after changing facts some old answers can
  linger for up to 24 hours.

## Game top 10
Mac's Big Gulp saves winners' names through `/scores` in this Worker, using `VISITS`. Until the
Worker is redeployed, the game keeps a top 10 on each visitor's own device instead. To remove
an entry, edit the `gulp_top` key in the `VISITS` KV namespace in the Cloudflare dashboard.

## Guestbook
The guestbook page (`pages/guestbook.html`) saves notes through `/guestbook` in this Worker,
using `VISITS` (keys `gb_notes` for published notes and `gb_pending` for notes waiting for
approval). **It needs this Worker redeployed (step 2) before notes can be saved**; until then the
page shows only Vishal's welcome note and says it couldn't pin new ones.

- Every new note waits for approval. The person who wrote it sees it on their own device in the
  meantime, marked "Waiting for approval".
- To moderate, open **https://www.vishaljohn.com/pages/guestbook.html?admin**, enter your
  `ASK_LOG_KEY`, and tap **Show pending notes**. Approve or reject each one; published notes get a
  Delete button. The key is remembered only until that browser tab is closed.
- Built-in protection: links are blocked, a word filter and the AI screen out rude notes, one note
  per visitor every 5 minutes, at most 100 notes waiting, and hidden-field bot trapping.

## Tuning
- Edit `SYSTEM_PROMPT` in `cloudflare-worker.js` to add or correct facts, then redeploy.
- The model is set by `MODEL` (currently Llama 3.3 70B). See
  https://developers.cloudflare.com/workers-ai/models/ for other free-tier models.
