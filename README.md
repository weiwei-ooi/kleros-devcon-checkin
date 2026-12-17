# Kleros at Devcon: booth site

The site behind the Kleros booth at Devcon, at **https://devcon.kleros.io**. During the event, visitors scan the
booth QR, check in on their phone and get a merch ticket in their tier's colour, plus a "Picked for you" screen
about the Kleros product that fits them. More steps unlock better merch. Every check-in lands in a Google Sheet,
matched to a Kleros pipeline with a priority, an owner and a next step. Between Devcons the same address is a
thank-you page with the Kleros socials and the Luma calendar.

- **Repo:** https://github.com/kleros/kleros-devcon-checkin, the only source. Netlify deploys from it.
- **Site:** static HTML/JS in `site/`, no build step. The printed QR codes point at the site root, every year.
- **Backend:** one Google Apps Script web app (`apps-script/`), writing to a fresh Google Sheet each edition.
- **Settings:** one file, `site/config.js`. A new edition is a config change, not a code change.
- **Curate game and staff desk:** `/curate/` and `/staff/`, Fortunato's, with their own backend. See
  [Curate game and staff desk](#curate-game-and-staff-desk).

| Guide | For |
|---|---|
| [`docs/DEPLOY.md`](docs/DEPLOY.md) | Deploying the site and the backend, Script properties, the order on opening day |
| [`docs/NEW_EDITION.md`](docs/NEW_EDITION.md) | The checklist for the next Devcon |
| [`docs/AFTER_THE_EVENT.md`](docs/AFTER_THE_EVENT.md) | Closing, the post-event pipeline, the BD hand-off, the 12-month deletion |
| [`docs/RESEARCH_AGENT.md`](docs/RESEARCH_AGENT.md) | Agents that research leads while the event runs |
| [`docs/events/`](docs/events/) | Dated notes per edition: dates, stock, numbers, lessons, deletion date |

## One codebase, one folder per conference

Kleros runs this booth site at two conferences a year. They share **one codebase**; each conference only adds a folder:

```
site/                  the shared site (and Devcon's settings and look, so devcon.kleros.io deploys as before)
editions/ethcc-10/     EthCC [10]: config.js, theme.css, assets/merch/… laid over site/
```

- `bash scripts/build.sh` copies `site/` to `dist/site`; `bash scripts/build.sh ethcc-10` then lays `editions/ethcc-10/`
  over it. Any file in the folder replaces the shared one with the same path: `config.js` (required), `theme.css` (its
  look, loaded after the shared styles), pictures, and `matching.js` or `quiz.js` only if a conference truly needs its own.
- A conference can restyle the shared page (`theme.css`) or bring a page of its own. **EthCC [10] has its own concept,
  "Le Jury"** (`editions/ethcc-10/index.html` + `jury.js`): enter your project → *Sélection officielle* pass (baguette) →
  talk to the team, then *Stay in touch* (the Connect action) → *Prix du Jury* (marinière or béret), handed over with one
  hold on the pass (the redeem action). It uses the same backend actions, Sheet, dashboard and matching as Devcon.
- **Netlify:** one site per conference, all from this repo. `netlify.toml` runs `scripts/build.sh` with `$EDITION`:
  devcon.kleros.io leaves it unset; ethcc.kleros.io sets `EDITION=ethcc-10` (Site configuration › Environment variables).
  Each domain is one CNAME in Cloudflare.
- **Backend:** each conference gets its own Apps Script project and Sheet: `bash scripts/apps-script-bundle.sh ethcc-10 | pbcopy`,
  then paste its `/exec` URL as `endpoint` in that folder's `config.js`.
- **Demo:** `bash tests/demo.sh open ethcc-10`, then `python3 tests/mock.py 8790`.
- A fix in `site/` reaches every conference at its next deploy. A new conference: copy a folder, change its `config.js`
  and `theme.css`, add a Netlify site and a DNS record.

Settings a conference can add in its `config.js`: `merch.title` and `merch.fine` (the merch box), `merch.steps`
(rewording a level-up step, e.g. `connect`), `merch.collected` and `merch.again` (ticket copy after merch),
`curate: false` (no Curate game card), `localKeywords` (companies and campuses visitors there mention).

## Ask Kleros: booth docs at `/docs`

The questions people ask at the booth most, ready to hand over in one tap (from the team's booth brainstorm with
Fortunato and Lucia). A teammate opens `/docs` on their phone, taps the visitor's question and turns the screen around:

- **On Telegram** (when the conference has a bot in `config.js`): the visitor scans, Telegram opens, the bot sends the
  answer with its links, and the *Doc requests* tab logs who asked what. A week later the bot sends **one** follow-up
  ("did you get a chance to look?", with a link to Connect). A second question joins the same follow-up; `/stop` cancels.
  `telegramSetup` installs the daily `docFollowUps` trigger. Run `closeEvent` about 8 days after the event: it removes the
  bot token, so follow-ups still pending then are not sent (it warns).
- **On your phone**: the visitor scans and gets the same answer and links on the web, nothing stored.

The ten packs live in `site/docs-packs.js` (question, who asks it, a short answer, links, and the agent prompt where one
applies). Re-check every link and product status before each event; enterprise wording goes through Facu.

## Three phases

`phase` in `site/config.js` decides what the site shows. `EVENT_STATUS` in the backend decides whether it writes.

| `phase` | Visitors see | Backend |
|---|---|---|
| `'closed'` (default; anything unknown counts as closed) | Thank-you page: "Thanks for visiting Kleros at …", "Follow us on Luma for future events", every Kleros social, the footer tagline. No form, no merch, no Curate card, no calls to the backend. `/connect` shows the same card | Closed after `closeEvent()` |
| `'upcoming'` | See-you-soon page with the edition, city and dates, Luma and the socials. No form | Open once `newEdition()` has run |
| `'open'` | The check-in: merch ladder, form, ticket, level-up steps, Kleros 101, "Picked for you" | Must be open first |

When `EVENT_STATUS` is not `open`, the four visitor actions (check-in, verify, connect, kiosk) answer
`{ ok: true, closed: true }` and write nothing; an open page that gets this answer drops its queue and switches to
the thank-you page. So the backend opens before the site does, and the site closes after the backend.

## How config drives an edition

`site/config.js` is a plain global (`KLEROS_BOOTH_CONFIG`) read by the pages, the backend (the bundle puts it in front
of `Code.gs`), the poster script, the tests and the demo. It holds:

- **The edition:** `edition`, `city`, `dates` (`start`, `end`, `label`), `timeZone`, `venue`, `siteUrl`.
- **Copy:** `slogan`, `tagline` (the footer keywords, last one gold), `hero`, `meta`, and the `closed` / `upcoming`
  page text. Copy may use `{edition}`, `{city}`, `{dates}`, `{deleteBy}` and `{contact}`.
- **Links:** `luma` and `socials` (shown on every phase), `blog`, `telegram` (bot and group), `follow`.
- **Privacy:** `privacy.contact`, `privacy.deleteBy` (12 months after the event) and the notice shown on every form.
- **Merch:** `merch.free` and `merch.tiers`: any number of tiers, each with an `id`, `name`, `color`, the steps it
  `needs`, the reward and its pictures. The page, the backend and the dashboard read the same ladder.
- **Booth:** `hubs` (the Community Hubs card), `staff` (first names for the Connect and dashboard dropdowns),
  `kiosk.resetSeconds`.
- **Derived, never written by hand:** `event` (`edition + ' ' + city`, stored with every row) and `blog.label`
  (`edition + ' booth'`, the Ghost label).

Two more files change per edition: `site/matching.js` (which pipelines are the focus, keywords, `LOCAL_KEYWORDS` for
the host city) and, with the owner, `site/quiz.js`. `bash scripts/check-edition.sh` fails if the edition, city, time
zone, venue or year appears anywhere else; dated notes go in `docs/events/`.

The step-by-step for a new year is [`docs/NEW_EDITION.md`](docs/NEW_EDITION.md).

## Start here (devs)

1. **Site:** Netlify, from the repo (`netlify.toml` publishes `site/` as is). Domain `devcon.kleros.io`, CNAME in
   Cloudflare. See [`docs/DEPLOY.md`](docs/DEPLOY.md).
2. **Backend:** `bash scripts/apps-script-bundle.sh | pbcopy`, paste over everything in the Apps Script editor,
   deploy a new version. Its `/exec` URL is `endpoint` in `site/config.js`. Run `setup` the first time, `newEdition`
   for a new Devcon. See [Backend](#backend-apps-script).
3. **Telegram bot:** add the @KlerosDevconBot token as a Script property and run `telegramSetup`. Until then nobody
   reaches a tier that needs Telegram.
4. **Phase:** open the backend, then deploy the site with `phase: 'open'`. After the event: `closeEvent`, then
   `phase: 'closed'`.

`bash scripts/package.sh` runs the tests and the edition check, then builds `dist/kleros-devcon-deploy.zip` (the site
for Netlify, the backend as one file, the deploy guide) for handing over without the repo.

**Run locally:** `bash tests/demo.sh open` (or `closed`, `upcoming`), then `python3 tests/mock.py 8790` and open
http://127.0.0.1:8790/ (`/reset.html` starts over). The demo is a copy of `site/` talking to a mock backend, so
nothing reaches the live one. Mock keys: `kiosk-demo`, `dash-demo`; `/set?…` switches the mock's answers (claimed
states, closed status, failures). `python3 -m http.server -d site 8000` serves the real files, but they talk to the
**live** backend. An empty `endpoint` is demo mode (check-ins stay on the phone); never ship it.

## How a check-in works (`phase: 'open'`)

1. **Form.** *I'm a Student* (swaps company, role and team size for university and graduation year); name; company,
   role and team size; company or project website; **email** (the only required contact field, with "Did you mean
   …?" for common typos); LinkedIn and X (checked as a profile link or handle); "What brings you to Kleros?" (one
   focus card, required) plus "Also into" chips; "What are you building?"; the blog box (never pre-ticked).
2. **Saved.** The check-in is queued on the phone and posted to the backend. It leaves the queue only on a final
   answer; network and lock errors retry with backoff, and the backend dedupes on the client id. The server sets the
   ticket (`K-` and 6 characters), the time, the source (`qr` or `kiosk`) and the event.
3. **Blog.** Only if they ticked the box: the page asks Ghost to send its own confirm email, labelled `blog.label`.
   The booth never waits for it.
4. **Ticket.** In the tier's colour, with the reward, name, code and a ticking clock (a screenshot is easy to spot),
   then the level-up steps, Kleros 101, a **Play Curate** card, "Picked for you", the Community Hubs card if shown,
   and links. The "Connect with the Kleros team" button sits at the bottom.
5. **Level up.** Each tier's `needs` are steps: `telegram` (checked by the bot), `x` and `linkedin` (counted on tap),
   `quiz` (Kleros 101 on the page) and `connect` (sent the Connect form). The server's tier wins.
6. **One merch per person.** The backend compares every check-in with earlier ones of the event. The same email
   (lowercased, gmail dots and `+tags` ignored, common domain typos fixed) gives **Already claimed** and no tier. The
   same X handle, LinkedIn profile, or full name and company gives **Check at booth**: these are typed, not checked,
   so staff look first and giving merch on the dashboard marks it Claimed. One Telegram account unlocks one check-in.
   Reopening the page on the same phone shows the same ticket.
7. **Kiosk.** A booth tablet opened with `?kiosk=1` asks for the kiosk key first, sends it with each check-in, runs
   the same identity check, turns autocomplete off and resets after `kiosk.resetSeconds`. No Curate card, no level-up.

Staff hand over merch by the colour on the screen, then **hold the "Kleros team: hold to hand over" button on the visitor's ticket** for about a second (`{action:'redeem', id}`, no key: pressing it only costs the visitor their own merch). The backend ticks *Merch given* and the ticket turns green, *Merch collected ✓*, on every later look, so the same screen (or a screenshot of the old one) can't be used twice. A *Check at booth* ticket can be redeemed after staff look; an *Already claimed* one is refused. The dashboard's merch desk (`/admin`) shows each ticket's tier and
claim, and refuses Already claimed check-ins.

**Connect with the Kleros team** (`connect.html`, also `/connect`) is for people who want a real follow-up: name,
company, role, email, topics, project and link, timing, how to reach them, and who they talked to (a dropdown from
`staff`). It is pre-filled from the same phone's check-in and offline-safe. Each request adds a row to the **Hot
leads** tab with a pipeline and a suggested owner, marks the linked check-in *Wants call = Yes*, and, with
`ALERT_CHAT_ID` set, posts first name, company, pipeline and owner to a team chat. Staff can also flag someone they
talked to with **Hot Lead** on the dashboard.

## Backend (Apps Script)

One standalone Apps Script project, deployed as a web app (*Execute as: Me*, *Access: Anyone*). It runs as its owner,
so keep it on a Kleros team account, not a personal one. Each edition gets its own Sheet, named *Kleros &lt;edition&gt; · Booth Leads Database*.

Every request is a `POST` with a JSON body sent as `text/plain`; `GET` only answers `{ ok, service, status }`. Keys
never go in a URL. Guards are `require_(condition, error)`; `respond_` turns a failed one into `{ ok: false, error }`.

| Request | Key | What it does |
|---|---|---|
| check-in payload | `kiosk` on a tablet | Saves a check-in |
| `{action:'verify', id, tg, steps}` | none | Polled by the page: tier, Telegram state, claim; records the page's steps |
| `{action:'redeem', id}` | none | Hold-to-redeem button on the ticket: *Merch given* |
| `{action:'connect', rid, …}` | none | Connect page → *Hot leads* |
| `{action:'kiosk', key}` | `KIOSK_KEY` | Checks a kiosk key |
| `{action:'leads', key}` | `DASHBOARD_KEY` | All leads, for the dashboard |
| `{action:'merch', key, id, value}` | `DASHBOARD_KEY` | Merch desk: given or undone |
| `{action:'hot', key, id, by}` | `DASHBOARD_KEY` | Staff flag a hot lead |
| `{action:'queue', key, limit}` | `AGENT_KEY` (or `DASHBOARD_KEY`: full rows) | Leads waiting for research, best first |
| `{action:'enrich', key, ticket, agent, fields, note}` | `AGENT_KEY` | Research write-back, logged in *Agent log* |

The first five are visitor actions and stop when the event is closed. Keyed actions work any time.

**Lifecycle** (run in the editor; none of them logs a key or the token):

| Function | What it does |
|---|---|
| `setup` | First time: creates the Sheet, builds every tab, makes the keys, opens check-ins. Run again, it refreshes the tabs and never deletes one it doesn't know. Refuses a Sheet built for another event or a Leads tab with other columns |
| `newEdition` | A new Devcon, after updating `site/config.js` and pasting the bundle: a fresh Sheet, new keys, check-ins open. The old Sheet stays as it is |
| `openEvent` | Opens check-ins on the current Sheet |
| `closeEvent` | After the event: visitor actions answer "closed", the Telegram trigger stops, the Telegram and old Ghost properties go, every key changes. Safe to run again |
| `rotateKeys` | New dashboard, agent and kiosk keys; the old ones stop at once |
| `showKeys` | Sheet menu *Kleros › Show keys* |
| `telegramSetup`, `telegramStop` | Install or remove the bot's every-minute trigger |

Script properties are listed in [`docs/DEPLOY.md`](docs/DEPLOY.md#3-script-properties).

**Changing the backend:** edit `apps-script/Code.gs` (or `site/matching.js`, `site/config.js`), then
`bash scripts/apps-script-bundle.sh | pbcopy`, paste over everything in the editor, save, and *Deploy › Manage
deployments › ✏️ › Version: New version › Deploy*. The URL stays the same. Menu actions use the saved code at once;
the web app only changes on a new version. The bundle script also rewrites `apps-script/Config.gs` and
`apps-script/Matching.gs`, generated copies that the tests check against `site/`.

**Telegram check.** The page links to `t.me/<bot>?start=<client id>`. The visitor taps Start; the backend reads the
bot's messages (when a waiting page polls, and every minute from a trigger), asks Telegram whether that account is
in the group, saves the result and replies in the chat. Member lookups usually need the bot to be an admin of the
group, with no permissions; `telegramSetup` says whether they work. The bot's profile picture is `docs/telegram-bot-avatar.png`.

## The Sheet

`setup` and `newEdition` build **Read me**, **Leads** (one row per check-in, colour-coded column groups: Who they
are, What they told us, Kleros fit, Background research, Team follow-up, Merch tier, and a hidden System group),
**Hot leads**, **Priority queue**, **By pipeline**, **By level**, **Flags**, **Research queue**, **Dashboard** and
**Agent log**. The code finds columns by their row-2 header, so a Sheet from an older layout still reads; tabs the
team adds are kept. The **Kleros** menu re-runs matching, rebuilds the views, shows the keys, and loads or deletes the
fictional `(example)` rows and `Test:` rows.

Visitor text is stored as plain text: a value starting with `=`, `+`, `-`, `@`, a tab or a carriage return can't run
as a formula (the dashboard's CSV export does the same). Times are in `timeZone`.

## Matching

`site/matching.js` holds the Kleros tracks (keywords, product, owner, next step), the role and team-size options and
the form rules (email, X, LinkedIn, company), and the identity keys. `focus: true` marks the current pipelines: big
cards on the form and the only tracks that can be **Hot**. Level comes from role and team size (founders count as
decision-makers only with a team of 2 or more); a work email domain or a website and a detailed "What are you
building?" raise the fit score; students go to the Community track. The same file runs in the browser, in Apps
Script and in Node. Bump `MATCHING_VERSION` on every change; the dashboard warns when the backend's differs. After
changing it, redeploy both, then *Kleros › Re-run use-case matching*.

## Curate game and staff desk

Fortunato's part of the booth. Full guide: [`apps-script/staff-desk/README.md`](apps-script/staff-desk/README.md).
Don't edit `site/curate/`, `site/staff/` or `apps-script/staff-desk/` without him.

- **`/curate/`** (`site/curate/`) is a 90-second Kleros Curate game: three fictional apps, each with a list of
  entries; players swipe each entry Correct or Wrong and tap the wrong part. The score gives a tier on the same merch
  ladder, a second way to earn merch. It reads `/config.js` for the merch names and pictures only when there are
  exactly 3 tiers; otherwise it uses its own copy. Settings (thresholds, counted tries, sold-out fallbacks, its
  server) are in `site/curate/settings.js`.
- **Its own backend:** `apps-script/staff-desk/Code.gs`, bound to its own sheets, with its own bot (@KlerosBoothBot).
  Players verify with Telegram by default (a *Switches* tab can pick badge or no check, pause merch or mark a tier
  sold out) and get 2 counted tries for the whole event. It never calls the check-in backend; game scores are not in
  the booth Sheet.
- **`/staff/`** (`site/staff/`) is the staff merch desk for the game: staff scan the QR on the player's game ticket.
- The check-in ticket shows the **Play Curate** card only while the check-in is open, and never on a kiosk tablet.
- **Checks:** `node scripts/curate-check.js` after any change there (`--sim` reruns the tier calibration).
- **Posters:** the game has its own QR set, made with `qr/make_qr.py` (see [`docs/NEW_EDITION.md`](docs/NEW_EDITION.md#7-posters)).

## File map

| Path | What it is |
|---|---|
| `site/index.html`, `site/checkin.js` | Visitor page: the closed and upcoming pages, or the ladder, form and ticket |
| `site/connect.html`, `site/connect.js` | "Connect with the Kleros team" → *Hot leads* |
| `site/admin.html`, `site/admin.js` | Team dashboard at `/admin`: stats, lead list, merch desk, Hot Lead flag, CSV export (dashboard key) |
| `site/config.js` | Every per-edition setting |
| `site/matching.js` | Matching rules, form options and rules, identity keys, merch steps |
| `site/quiz.js` | The Kleros 101 questions (the owner's content) |
| `site/docs.html`, `site/docs.js`, `site/docs-packs.js` | *Ask Kleros* at `/docs`: the questions visitors ask most, each with a short answer, links and a hand-over QR (page or Telegram) |
| `site/vendor/qrcode.js` | QR code generator (Kazuhiko Arase, MIT), served locally so the QR works on weak booth Wi-Fi |
| `site/assets/` | Logos and merch pictures (`assets/merch/`) |
| `site/_headers`, `site/robots.txt` | No-cache for the versionless scripts, CSP and security headers, dashboard kept out of search engines |
| `site/curate/`, `site/staff/` | Curate game and its staff desk (Fortunato's) |
| `apps-script/Code.gs` | Backend: check-ins, identity checks, Sheet tabs and views, dashboard and research API, merch tiers, Telegram bot, event lifecycle |
| `apps-script/Config.gs`, `apps-script/Matching.gs`, `apps-script/DocPacks.gs` | Generated copies of `site/config.js`, `site/matching.js` and `site/docs-packs.js` |
| `apps-script/staff-desk/` | The Curate game's backend (Fortunato's) |
| `scripts/apps-script-bundle.sh` | Prints the backend as the one file that lives in the Apps Script editor |
| `scripts/package.sh` | Tests, edition check, generated-copy check, then the handover zip |
| `scripts/check-edition.sh` | Finds edition details written outside `site/config.js` |
| `scripts/post-event/` | After the event: check-ins → people → research brief → ranking → BD workbook |
| `scripts/curate-check.js` | The Curate game's checks |
| `tests/` | Node tests (no dependencies), the mock backend and the local demo |
| `qr/make_qr.py` | Booth QR posters from `site/config.js`; output in `qr/<event>/`, fonts in `qr/fonts/`, designed QR art in `qr/art/` |
| `docs/` | Deploy guide, new-edition checklist, after-the-event guide, research agent playbook, dated notes in `docs/events/` |
| `netlify.toml` | Publishes `site/`; `/admin` and `/connect` without `.html` |

## Tests and tooling

| Command | What it does |
|---|---|
| `bash tests/run.sh` | Every test: ES5 lint of `site/*.js`, config schema and booth rules, matching, backend scenarios in a fake Apps Script world, the post-event pipeline on fictional fixtures, Python syntax |
| `bash tests/demo.sh [open\|closed\|upcoming]` + `python3 tests/mock.py 8790` | Clickable local demo against a mock backend |
| `bash scripts/check-edition.sh` | Edition details outside `site/config.js` |
| `bash scripts/package.sh` | All of the above, then the handover zip |
| `node scripts/curate-check.js` | The Curate game's checks |

## What updates by itself

| Change | Shows up |
|---|---|
| Check-ins, Sheet edits, team notes, research | At once; the dashboard re-reads every minute |
| `site/` | On the next Netlify deploy (a push to the repo). Phones pick up the no-cache scripts on their next load |
| `apps-script/Code.gs`, `site/config.js` or `site/matching.js` in the backend | Only after pasting the bundle and deploying a new version |
| The game's *Switches* tab | Within a minute, no deploy |

## Privacy

Cooperative Kleros is the controller. The page shows its own notice (`privacy.notice`): what is collected, why
(follow-up, the blog if ticked, public professional research, the one-merch check), where it is stored and the
deletion date (`privacy.deleteBy`), and how to ask for access or deletion. The blog box is never pre-ticked; Ghost
handles its own double opt-in. Research uses public professional information only, and research agents never get
email addresses, Telegram details or system ids. Every copy of the data is deleted by `privacy.deleteBy`
([`docs/AFTER_THE_EVENT.md`](docs/AFTER_THE_EVENT.md#5-delete-the-data-by-privacydeleteby)). The Curate game has its
own notice and sheets (its README, *Personal data*).

## New Devcon year

See [`docs/NEW_EDITION.md`](docs/NEW_EDITION.md).
