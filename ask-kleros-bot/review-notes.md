# Ask Kleros bot: design review (Bot.gs as of 21 Dec, 17:03)

## 0. Before anything: what the user actually tested is stale
- `ask-kleros-bot.bundle.gs` and `dist/ask-kleros-bot.gs` (18–19 Dec) are the OLD bot ("Thanks! I've passed this to the Kleros team…", no routing). Regenerate both from Bot.gs and redeploy.
- `ask-kleros-bot/knowledge.md` does not exist, so the bundle sets `KNOWLEDGE = ""`. The model knows only the 10 doc packs. That is why answers feel thin.
- README is stale: it mentions FLAG_SCORE, scores, startPolling/stopPolling and 👀 alerts. None of these exist in Bot.gs.

## 1. Persona walkthroughs (T = tap, M = typed message)

**1. PM founder, `/start ev-ethcc`.** Welcome + 4 packs + "More questions". M1 gets an AI reply with up to 4 link buttons, 3 suggestions and the team button (8 buttons, which is heavy). Then M2, then T "Talk to team" (Project is known) → "Where are you at?" (no Cancel) → T stage → review card "send to Juan" → T Send → hot → "Sent! Juan…". **2M + 3T.**
- The review card names Juan *before* `judge_`. The judge can change the topic (different owner) or the tier. The person was told "They'll message you here", then gets "goes through requests every day" (warm) or "Thanks, noted!" (cold). That is a broken promise.
- The source (`ethcc`) is never shown to the team: it is not in REQUEST_HEADERS and not in leadCard_. Chain (Base), question count and the actual questions are also lost. The team sees only a 14-word summary.
- Stuck state: after the stage prompt, any typed question ("does it work on Base?") is appended to `need` in teamStep_ and the stage prompt shows again. The question is never answered. This lasts until they tap or `st` expires (1 h). /questions and pack taps don't clear `st`.

**2. Agent-marketplace dev, first message "talk to a human".** AI intent wants_team → the AI reply (often itself asking "what are you building?") **plus** askTeam_ asking the same question = two messages, duplicate question. M2 project → `extract_` (2nd Claude call) → stage T → review T Send → `judge_` (3rd call). **2M + 2T, 3 serial Claude calls + ~10 Sheet round-trips**, which is the lag. Topic ai-agents → Fortunato ✓.
- No-AI fallback regex `talk|team|call|meet|…` sends "how does the contract call the arbitrator" into the team flow.

**3. Enterprise legal-tech, vague.** Gets the `business` pack. Its links include "Contact the team" → kleros.io/contact, which leads out of the bot. The team flow asks "what are you building?" and Building/next months/Exploring, which is wrong framing for a company. Company name and role aren't asked. A vague message likely rates warm → digest, untagged, so Lucia may never see it. Routing enterprise → Lucia, backup Facundo ✓.

**4. Student tapping everything.** Each pack tap adds to `Questions`. On the 3rd tap the team button appears (taps ≠ intent). Team → "what are you building?" → "just a student" → Exploring → review "send to Fortunato" → cold → "Thanks, noted!" No ping ✓. **But** the digest "Asked a lot" lists anyone with ≥4 Questions and empty `Request`, which includes taps-only browsers *and every cold-rated person*. The team gets pinged for exactly the people the filter rejected. Opted-out people are listed too.

**5. Spammer / PNK price / injection.** The rules hold for the price question. Abuse vectors:
- **Note spam:** after any hot lead, `/team` → note step → each note is posted to the team thread. This can be repeated forever.
- **Hanging note step:** if they ignore "Nothing to add", their next real question (within 1 h) is forwarded to the team as a note, unanswered.
- **Cold loop:** a cold lead sets `Request` back to '', so `/team` can be retried endlessly. Each attempt costs an `extract_` and a `judge_` call, and neither counts toward DAILY_AI_LIMIT. There is no global daily cap (many accounts = unbounded cost).
- **Fake hot:** "We're <big exchange>, live, need an oracle" with injection reads as hot to a judge prompt that says "when unsure choose hot".
- **Formula re-injection bug:** `update_` rewrites the whole row from `getValues()`. A stored `'=IMPORTXML(…)` comes back as `=IMPORTXML(…)` and is written raw, so it becomes a live formula on the next update.

**6. Juror wants to stake.** Gets the become-juror pack. After 3 Qs, "Talk to the team" asks "what are you building?" (nonsense for a juror). Owner Francis has no Telegram handle, so the tag is bold text and pings no one. Jurors should go to the community chat, not the team flow.

**7. Spanish DAO person.** AI replies in Spanish, but every fixed string (stage buttons, review card, "Sent!", errors, pack titles) is English. `match_` ignores accented words. The judge summary language is unspecified, so the team may get a Spanish summary. Routing governance → Alexandre ✓. The visitor's language isn't shown on the card.

**8. Organiser.**
- Claim: no lock, so two simultaneous taps both "win". The claim posts a new "@x is on it" message (group noise) instead of editing the card. "Not a fit" is one unguarded tap, and the visitor is never told, though they were promised a message.
- Contact link is `tg://user?id` only. It isn't clickable if the visitor's forward-privacy is restricted. Use `https://t.me/<username>` first.
- Reminder: one backup tag at 24 h, then silence forever. The visitor isn't told either.
- Warm leads in the digest have no claim buttons and no status, so they can't be tracked.
- Team chat failure (bot removed, group upgraded to a supergroup so the chat id changes): `teamSay_` returns null, the visitor is still told "Juan has your request", there's no Message ID so remind skips it, and the **lead is silently lost**.
- `/teamhere` sent by an admin in a DM silently moves ALL production leads to that DM.
- Admins are identified by username (which can be changed or taken over). Use numeric IDs.
- The digest HTML is cut at 4000 chars (`slice`), which can break a tag, and then Telegram rejects the whole digest.

## 2. Other bugs
- Stale buttons: `send`/`link`/`edit` after `st` expires (1 h) do nothing, so a finished lead is lost silently. A stale `g:` builds a card with no project, routed to partnerships.
- Suggestion buttons map by index into `sg<id>`, which is overwritten by every answer. Tapping an older suggestion asks a different question.
- Double-tap Send → two concurrent `send_` → duplicate lead (no lock).
- Warm: `askTeam_` later says "already with X, who will message you" (false). Notes for warm are "Passed on" but go nowhere (no Message ID).
- `reply_to_message_id`/`allow_sending_without_reply` are deprecated; use `reply_parameters`.
- `person_` race: two fast first messages → duplicate People rows.
- Privacy text omits that messages go to Anthropic (processor) and offers no self-serve delete. Kleros is a French coop, so GDPR applies.

## 3. Prioritised fixes
1. **Ship the real bot:** write `knowledge.md`, run `bash scripts/bot-bundle.sh > ask-kleros-bot/ask-kleros-bot.bundle.gs` and copy it to `dist/`, rewrite the README, redeploy as a new version.
2. **Kill stuck states.** In `onText_`, before `teamStep_`: if `st.step` is `stage` or `review` and the text looks like a question (`/\?$|^(how|what|can|does|is|why|which)\b/i`) or the step is `note`, clear the state and call `answer_`, then re-offer: "Want me to send your request now?" [Send][Not now]. Add a Cancel row to the stage prompt. Set the `setState_` TTL to 21600. In `onButton_`, `send`/`g:` with no `st.project||st.need` → `askTeam_(from)` (rebuild from People).
3. **Don't promise before judging.** Review copy: "Here's what I'll pass to the Kleros team:" … "Look right?". Only the hot reply names the owner: "Sent to Juan (prediction markets at Kleros). Juan will message you here on Telegram, usually within a day." Warm: "Thanks! The team reviews these daily and will reach out if there's a fit." Never show the review card for cold. Instead, after judging cold: "Thanks! For now the docs and the community chat are the fastest way in…"
4. **Richer lead card.** Add `Source`, `Questions`, `Language` (`from.language_code`), `Chain` and `Org` to REQUEST_HEADERS and the card, plus the last 3 visitor messages (escaped, ≤200 chars each). Put `https://t.me/<username>` first: "Message: <a href="https://t.me/vis">@vis</a>". Add to the judge prompt: "summary in English; hot requires a named project/org AND a concrete need; claims of being a big brand without a link → warm".
5. **Topic-aware asks.** In `askTeam_`, when topic is `enterprise`: "What's your organisation and your role, and what kind of disputes come up?", with stage buttons [Need a solution now][Planning this year][Just learning]. When topic is `jurors`: no team flow; reply "Juror questions are best answered in the community chat: t.me/kleros" plus the juror pack.
6. **Abuse caps.** Count `extract_`/`judge_` calls in `underLimit_`. Add a global `DAILY_TOTAL_LIMIT` (e.g. 3000). Allow at most 1 request per person per 7 days (keep `Request='Cold <date>'`). Allow at most 3 notes per request, then: "Got it, Juan already has your details." Wrap `send_` in `LockService` and re-check `st.step==='review'`.
7. **Digest/claim.** Busy list = Questions counts *typed* messages only (new column `Typed`), ≥4, no Requests row, not opted out. Give warm leads a [✋ Take] button each. On claim: lock, then `editMessageText` appending "✋ Taken by @x" (no new message), and DM the visitor: "Juan from Kleros has picked up your request and will message you shortly." On "Not a fit", tell the visitor: "Thanks for reaching out! It isn't a fit right now; here's where to go…". Second escalation at 48 h to `ADMINS`.
8. **Team chat failure:** if `teamSay_` returns null, DM each admin ID and set Status 'Undelivered'. Handle `message.migrate_to_chat_id` by updating TEAM_CHAT_ID. `/teamhere` in a DM → require `/teamhere confirm`.
9. **Speed:** cache the People row in CacheService (`p<id>`, 6 h). Write both log rows in one `setValues`. Skip `extract_` when the AI already captured Project/Need (pass it the AI's `lead`). Send "Got it, one sec…" before `judge_`. Cap buttons at 5 (2 links + 2 suggestions + team).
10. **`wants_team` duplication:** when the intent is wants_team, don't send `ai.reply` (or tell the model "reply ≤1 sentence acknowledgement, no question").
11. **Formula fix:** in `update_`, map every cell with `cellText_`, or write only the patched cells via `setValue`.
12. **i18n:** a small `T[lang]` table for ~12 fixed strings (en/es/fr/zh), keyed by `from.language_code`.
13. **Misc:** suggestion callback `s:<msgId>:<i>` with the cache keyed per message. `reply_parameters`. Numeric ADMIN IDs. Privacy copy: "…Answers are generated with Claude (Anthropic). Send /forget to delete everything we hold." Implement `/forget`. Chunk the digest at 3500 on line breaks.
