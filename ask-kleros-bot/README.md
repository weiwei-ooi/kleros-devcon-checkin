# Ask Kleros bot

The Kleros assistant on Telegram, for every event and for anyone who finds it. It answers from the same doc packs as
the Ask Kleros page (`site/docs-packs.js`), leads people to the right docs with suggested questions, lets builders
reach the team through a short filter, and flags engaged people to the team chat with their Telegram handle.
Everything is logged in a Google Sheet: **People** (one row per person, with score, topics and what they build),
**Conversations** and **Requests**.

## Set up (about 15 minutes, once)

1. **Create the bot.** In Telegram, open @BotFather, send `/newbot`, name it *Ask Kleros*, pick a username such as
   `AskKlerosBot`. BotFather replies with a token: keep it secret, never paste it in a chat or a document.
2. **Make the Sheet and the script.** New Google Sheet "Ask Kleros bot" (in the Kleros Drive) › Extensions ›
   Apps Script. Replace everything in `Code.gs` with the output of `bash scripts/bot-bundle.sh` (or the file
   `dist/ask-kleros-bot.gs`). Save.
3. **Keys.** Project Settings (gear) › Script properties › add:
   - `TELEGRAM_BOT_TOKEN`: the token from BotFather
   - `ANTHROPIC_API_KEY`: a Claude API key (console.anthropic.com), for the AI answers. Without it the bot still
     works with buttons and keyword matching.
   - `ADMINS` (optional): Telegram usernames allowed to set the team chat, comma-separated (default `weiwei_ooi`).
   - `MODEL` (optional, default `claude-haiku-5-5`), `PRIVACY_CONTACT` (optional, the address in /privacy).
4. **Run `setup`** (pick it in the function menu, Run, accept the permissions).
5. **Deploy.** Deploy › New deployment › type *Web app* › Execute as *Me*, Who has access *Anyone* › Deploy.
6. **Add the script property `WEBAPP_URL`**: the web app URL ending in `/exec` (Deploy › Manage deployments). Then
   **run `setWebhook`.** Telegram now sends messages to the script. Message the bot to test.
7. **Team alerts.** Add the bot to the team's Telegram group and send `/teamhere` there (from an admin username).
   Contact requests (🔥) and engaged visitors (👀) are posted there.
8. On the event sites, set `telegram.bot` in `config.js` to the bot's username, so the Ask Kleros page offers
   "On Telegram" (`/start doc-<id>`). A poster or booth QR can use `https://t.me/AskKlerosBot?start=ev-ethcc` to tag
   where people came from.

After any change to `Bot.gs` or the doc packs: paste the bundle again, then Deploy › Manage deployments › edit ›
New version (the URL stays the same, no need to rerun `setWebhook`). `webhookInfo` shows Telegram's view if
messages stop arriving.

## How it decides

- **Answers:** Claude answers only from the doc packs (and says so when they don't cover a question), at most about
  90 words, in the visitor's language, following the Kleros messaging rules (no betting words, no PNK price or
  returns, no comparisons). Each answer brings the pack's links and up to three suggested next questions as buttons.
- **Talk to the team:** what they build (a real sentence), a link (optional), role, timing. Founders, developers and
  BD with a timing of *now* or *next 3 months*, or anyone with a link who isn't *just exploring*, go to the team
  chat; early explorers get the docs and the community chat, and can try again later.
- **Engaged visitors:** each question, opened doc pack and builder signal adds to a score; at 6 the team chat gets
  one message with their handle, topics and what they build. Change `FLAG_SCORE` in `Bot.gs` to tune it.
- **Privacy:** `/privacy` says what is kept and why; `/stop` means the team won't message first.

`ask-kleros-bot.bundle.gs` is that paste, kept in the repo (regenerate it with `bash scripts/bot-bundle.sh > ask-kleros-bot/ask-kleros-bot.bundle.gs`).

Tests: `node tests/bot.test.js` (Telegram and Claude are mocked).

## If the bot goes quiet: use polling (recommended)

Apps Script answers Telegram's webhook calls with a redirect (302). Telegram counts that as a failure and keeps retrying
the first message, so later messages never reach the bot. Run **startPolling** once from the editor instead: it removes
the webhook and adds a one-minute trigger (`poll`) that listens to Telegram continuously, so replies come within seconds.
**stopPolling** switches it off. No web-app deployment is needed in this mode.
