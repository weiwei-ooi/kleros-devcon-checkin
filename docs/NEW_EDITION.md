# New Devcon year: the checklist

Everything that changes between editions lives in `site/config.js`, plus the pipelines in `site/matching.js` and the
quiz in `site/quiz.js`. Work through the steps in order. Reference for each command: `docs/DEPLOY.md`.

## Before you start

- **Last edition is closed.** In the Apps Script project, *Project settings › Script properties* shows `SHEET_EVENT`
  = last edition's event and `EVENT_STATUS` = `closed` (from `closeEvent()`, run with last year's `site/config.js`).
  If `SHEET_EVENT` is missing, add it by hand with last year's event name (its `edition` and `city`, as
  `<edition> <city>`) before you touch config.js. Running `closeEvent` with the new config would pin the old Sheet to
  the new event, and `newEdition` would then refuse.
- **One source.** Work in the Kleros org repo, with `site/curate/` and `site/staff/` in it.
- **Read last year's notes** in `docs/events/`: stock, numbers, lessons.
- **Gather:** dates, venue, booth number, the merch list with stock and a photo of each item, the staff at the booth
  (first names), the pipelines BD wants this year, and a shared inbox for privacy requests.

## 1. Dated notes

Start `docs/events/<edition>.md` (lowercase, dashes, like last year's file). Dates, venue, stock, what you deployed
and the deletion date go there, never in the README or these guides. `scripts/check-edition.sh` allows the edition's
name only there and in `site/config.js`.

## 2. `site/config.js`

- `phase: 'closed'` for now (`'upcoming'` in step 11). Leave `endpoint` alone: the backend keeps its URL.
- `edition`, `city`, `dates` (`start` and `end` as `YYYY-MM-DD`, `label` as the page shows it), `timeZone` (an IANA
  name like `Area/City`), `venue`.
- Copy: `hero`, `meta`, `closed`, `upcoming`, and `slogan` / `tagline` if the message changes (the posters follow).
- `merch`: `free`, then the tiers. Each tier has an `id` (lowercase letters, unique), `name`, `color` (`#rrggbb`),
  `needs` (steps from `checkin`, `telegram`, `x`, `linkedin`, `quiz`, `connect`, always including the previous tier's),
  `how`, `reward`, `short` (how the reward reads mid-sentence) and `img`. Decide the ladder with the owner, using last
  year's lessons. The Curate game and staff desk read it only with exactly 3 tiers: any other number, tell Fortunato.
- `hubs`: `show`, and the list (the card adds `dates.label` and `venue`). Keep the copy neutral: the hubs are not
  Kleros-run.
- `staff`: first names for "Who did you talk to?" on the Connect form and the dashboard's Hot Lead button. Empty
  means free text.
- `privacy.contact` (a shared inbox), `privacy.deleteBy` (12 months after `dates.end`, written as the page shows it).
  Re-read `privacy.notice` against what the form collects; if anything changed, have it reviewed.
- Check the links: `luma`, `socials`, `telegram` (bot and group), `follow`, `blog`.
- Never write `event` or `blog.label`: they are derived from `edition` and `city`.
- Keep `endpoint`, `phase`, `edition`, `city`, `slogan` and `tagline` each on one line, as they are: the poster
  script and the demo read them by regex.

## 3. Merch pictures

Put one small square JPEG per item in `site/assets/merch/` (about 10 KB each) and list them in each tier's `img`.
`tests/config.test.js` fails if a file is missing. Remove pictures no tier uses.

## 4. Matching and the quiz

- `site/matching.js`: move `focus: true` (and its `card`) to this year's pipelines, set `showcase` for the "Picked
  for you" list, adjust the keywords (no everyday words: "chain" matches "blockchain"), replace `LOCAL_KEYWORDS` with
  the host city's companies and campuses, and bump `MATCHING_VERSION`. The research agents read their priorities
  from the same entries.
- `site/quiz.js`: review the three Kleros 101 questions with the owner. It is the owner's content: don't rewrite it
  alone.

## 5. Ghost label

In Ghost admin, create a member label named exactly `blog.label`, which is `<edition> booth`. The page tags blog
sign-ups with it; Ghost sends its own confirm email.

## 6. Checks and the local demo

```bash
bash scripts/apps-script-bundle.sh > /dev/null   # refresh the generated copies in apps-script/
bash tests/run.sh
bash scripts/check-edition.sh                    # move anything it finds to config.js or docs/events/
bash tests/demo.sh open && python3 tests/mock.py 8790
```

At http://127.0.0.1:8790/, on a phone-sized window and on desktop: the ladder, a check-in, the student path, the
email suggestion, the handle errors, each claimed state (`/set?claimed=email`, `x`, `linkedin`, `telegram`,
`review`), the kiosk gate (key `kiosk-demo`), the Connect form and `/admin` (key `dash-demo`). Then
`bash tests/demo.sh upcoming` and `closed`, and look at those pages too.

## 7. Posters

```bash
pip install "qrcode[pil]" opencv-python-headless zxing-cpp
python3 qr/make_qr.py --print-config     # badge, slogan, tagline and output folder; draws nothing
python3 qr/make_qr.py                    # the check-in set, into qr/<event>/
```

It writes the 6×8 in table poster, an A4 PNG and print-ready PDF, a square sticker and plain PNG/SVG codes, and checks
that each one scans. If the Curate game runs, make its set too (the perk line comes from the game's owner; keep the
trailing slash):

```bash
python3 qr/make_qr.py https://devcon.kleros.io/curate/ --name=curate-kleros-qr \
  --headline="Play Kleros Curate" --perk="Help an app clean its list in 90 s, win merch"
```

Test-scan the prints with a few iOS and Android phones before printing a batch; the Curate address is longer, so
its code is denser. Old posters still work (the address never changes), but their badge names the old edition.

## 8. Backend: a fresh Sheet

1. `bash scripts/apps-script-bundle.sh | pbcopy`, paste over everything in the existing project, save, and *Deploy ›
   Manage deployments › ✏️ › Version: New version › Deploy*.
2. Run `newEdition` in the editor. It creates *Kleros &lt;edition&gt; · Booth Leads Database* in `FOLDER_ID` (or last
   year's folder), builds every tab, makes new keys, sets `EVENT_STATUS = open` and logs the new Sheet's URL. Last
   year's Sheet is not touched; it keeps its own deletion date.
3. Open the new Sheet: the *Kleros* menu appears. Share it inside the team only.
4. Optional: *Kleros › Load example rows* to see a filled-in table, then *Delete example & test rows*.

The backend now accepts check-ins, but nobody can reach the form until the site is `'open'`.

## 9. Keys

*Kleros › Show keys* shows three keys. Send each one in a private message to the people who need it:

- **Dashboard** key: booth staff, for `/admin` (lead list, merch desk, Hot Lead).
- **Research agents** key: whoever runs the research agents (`docs/RESEARCH_AGENT.md`).
- **Kiosk** key: whoever sets up the booth tablets.

Last year's keys stopped working. If a key leaks, run `rotateKeys` and hand out the new ones.

## 10. Telegram bot

1. In Telegram, @BotFather › `/mybots` › KlerosDevconBot › *API Token*. If last year's token was not revoked,
   revoke it now and take the new one.
2. Script property `TELEGRAM_BOT_TOKEN` = the token. Never paste it anywhere else.
3. The bot must be in the group (`telegram.group`). For member lookups, a group admin who can add admins makes it an
   administrator with no permissions.
4. Run `telegramSetup`. The log must say "Member lookups: working." It installs the every-minute trigger.
5. Optional: add the bot to a team chat and set `ALERT_CHAT_ID` to that chat's id, for Connect alerts.

Until this works, nobody reaches a tier that needs `telegram`. The bot's picture is `docs/telegram-bot-avatar.png`.

## 11. Site: `'upcoming'`

When you are ready to announce, set `phase: 'upcoming'` and deploy. Anyone scanning a poster sees the edition, city
and dates, Luma and the socials.

## 12. Rehearsal, the day before

Against the real backend, without opening the public site: set `phase: 'open'` in your local copy only (don't commit
it), run `python3 -m http.server -d site 8000` and open http://localhost:8000/. It posts to the live backend.

- Check in with a name starting `Test:` and an address you own; see the ticket and the row in *Leads*.
- Do the Telegram step, the quiz and the Connect form. Open `/?kiosk=1` with the kiosk key and check in once more.
- On `/admin` with the dashboard key: find the rows, give and undo merch, flag a Hot Lead.
- Ask the research agent for one lead from the queue.
- Clean up: *Kleros › Delete example & test rows*, and delete your test rows in *Hot leads* by hand. Test rows left in
  *Leads* would make later check-ins with the same email *Already claimed*.

The Curate game has its own test guide in `apps-script/staff-desk/README.md`.

## 13. Opening day: `'open'`

1. Open the backend's `/exec` URL in a browser: it must say `"status":"open"`.
2. Set `phase: 'open'`, commit and push; Netlify deploys. Check on a phone on the real domain.
3. Booth tablets: open `/?kiosk=1` and enter the kiosk key. Staff phones: `/admin` with the dashboard key.

Backend first, site second: an open site in front of a closed backend drops every check-in.

## 14. During the event

- Staff hand over merch by the colour on the ticket. *Check at booth* means the same X, LinkedIn, or name and company
  as an earlier check-in: look, then give it on the dashboard. If staff use the dashboard's merch desk, the Sheet
  records what went out.
- Work the *Hot leads* tab: set the Follow-up owner and Status as requests come in.
- Run the research agents every 2–3 hours (`docs/RESEARCH_AGENT.md`).
- Watch the *Dashboard* tab for stock: it counts check-ins per tier, so you see early which item will run out.

## 15. After the event

Follow `docs/AFTER_THE_EVENT.md`: `closeEvent()` as soon as the booth closes, then `phase: 'closed'`. Before you
leave the venue, put `privacy.deleteBy` in the team calendar with a named owner, and write it in
`docs/events/<edition>.md` with every place a copy of the data will live.

## The Curate game (its owner)

If the game runs again, Fortunato follows `apps-script/staff-desk/README.md`: new sights for the host city in
`site/curate/decks.js` (photos with their credits), fresh sheets and staff key for its own script, its bot token, the
merch settings in `site/curate/settings.js`, and `node scripts/curate-check.js --sim`.
