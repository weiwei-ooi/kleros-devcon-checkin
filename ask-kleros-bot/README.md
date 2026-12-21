# Ask Kleros bot

The Kleros assistant on Telegram (@AskKlerosBot), always on, for every event and anyone who finds it. Its job is
integrations: answer well, learn what people build as they chat, and get the serious ones to the right person at
Kleros with everything that person needs, without forms for real builders and without pinging the team for
random taps.

## What a visitor sees

1. They ask anything in their own words (or tap a popular question). Claude answers from the knowledge base
   (`knowledge.md`) and the doc packs (`site/docs-packs.js`, the same as the Ask Kleros page), with doc links and
   suggested next questions as buttons. If they mention a project, it explains how Kleros fits and asks one natural
   question about it. What they say (project, need, link, role, stage) is kept in the Sheet.
2. **Talk to the Kleros team** appears once it makes sense: they mention a project, ask about integrating, or have
   asked 3 questions. Typing "can I talk to someone" or /team always works.
3. The bot asks only what's missing (usually one tap: where they're at), shows a card of what it will pass on,
   and they tap Send. A question typed halfway through is answered, and the request waits.
4. Jurors are sent to the community chat instead of the team.

## What the team sees

Each request is rated by Claude:
- **Hot** (named project or organisation, real need Kleros meets, now or within months): posted at once in the
  leads group, tagging the topic owner from the **Routing** tab, with the visitor's link, project, what they wrote,
  where they came from. Buttons: **✋ I'll take it** / **Not a fit**. Not taken in 24 h → the backup is tagged.
  The visitor is told who has it.
- **Warm** (real but vague or early): in the daily digest at 9:00, no tags. The visitor is told the team reviews
  requests daily.
- **Cold** (no project, curious, spam): kept in the Sheet only. The visitor gets the docs and the community chat.

**Relay (nobody's personal Telegram needed):** the owner replies to the lead card in the leads group, and the bot
delivers it to the visitor as "💬 Juan from Kleros: …". The visitor's answers come back under the same card. Replying
also claims the lead. The visitor can tap "Ask the assistant instead" to go back to the AI. Anyone can still message
the visitor directly from the link on the card.

The daily digest also lists people who typed 4+ questions without asking for the team.

## The Sheet

- **Routing**: who owns each topic (name, Telegram username without @, backup). Edit freely; changes apply within
  10 minutes.
- **People**: one row per visitor: questions, topics, project, need, link, stage, request.
- **Requests**: every request with tier, owner, status, who took it.
- **Conversations**: every message.

## Commands

/start, /questions, /team, /privacy, /stop for everyone. Admins (script property `ADMINS`, Telegram usernames):
`/teamhere` in the leads group (once), `/reset` in a DM to be forgotten and test as a new visitor.

## Setup and updates

Script properties: `TELEGRAM_BOT_TOKEN`, `ANTHROPIC_API_KEY`, `WEBAPP_URL` (the web app URL ending in /exec),
`ADMINS`, optional `MODEL` (default `claude-haiku-5-5`), `PRIVACY_CONTACT`.

First time: paste the bundle into Apps Script, run `setup` (tabs, Routing, timers), Deploy › New deployment › Web app
(Execute as Me, Anyone), add `WEBAPP_URL`, run `setWebhook`, then `/teamhere` in the leads group.

After a change: `bash scripts/bot-bundle.sh > ask-kleros-bot/ask-kleros-bot.bundle.gs`, paste it, run `setup` if
columns changed, then Deploy › Manage deployments › edit › New version. `webhookInfo` shows Telegram's view if
messages stop arriving.

Tests: `node tests/bot.test.js` (Telegram and Claude mocked).
