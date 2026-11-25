# Deploying the Kleros Devcon booth site

Two parts: the **site** (static files on Netlify) and the **backend** (Google Apps Script, writing to a Google
Sheet). `site/config.js` holds every per-edition setting, the backend URL (`endpoint`) and the `phase` switch:
`'closed'` (thank-you page), `'upcoming'` (see-you-soon page) or `'open'` (the check-in).

For a new Devcon, follow `docs/NEW_EDITION.md`; this guide is the reference it points to.

## 1. Site on Netlify

Deploy only from the Kleros org repo, `kleros/kleros-devcon-checkin`. It holds the Curate game (`site/curate/`) and
the staff desk (`site/staff/`) too; a copy without them would delete those pages.

- **From GitHub (recommended, redeploys on every push).** Netlify › *Add new site* › *Import an existing project* ›
  GitHub › `kleros/kleros-devcon-checkin`. Leave the build command empty; the publish directory is `site` (set by
  `netlify.toml`).
- **Drag and drop.** Netlify › *Add new site* › *Deploy manually*, then drop the `site` folder (from the repo, or from
  `dist/kleros-devcon-deploy.zip`). To update: the site's *Deploys* tab › drop the folder again.

The domain, once:

1. Netlify › the site › *Domain management* › *Add a domain* › `devcon.kleros.io`.
2. Cloudflare (kleros.io's DNS) › DNS › `CNAME devcon → <site-name>.netlify.app`, **DNS only** (grey cloud) at first,
   so Netlify can issue the HTTPS certificate.
3. Wait for the certificate, then open https://devcon.kleros.io.

Cloudflare may cache in front of Netlify, so `site/_headers` serves the versionless scripts (`config.js`,
`matching.js`, `quiz.js`, `checkin.js`, `connect.js`, `admin.js`, `curate/*.js`) with `no-cache`. After a deploy,
test on the real domain. The dashboard is at `/admin` (dashboard key), the Connect page at `/connect`.

Keep one public copy only. Delete any preview copy on another host once the review is over: it would post to the
same backend and never get the thank-you page.

## 2. Backend (Google Apps Script)

One standalone Apps Script project. The web app runs as its owner, so keep it on a Kleros team account.

**To change it:** `bash scripts/apps-script-bundle.sh | pbcopy` in the repo (or `backend/Code.gs` from the handover
zip), paste over everything in the editor, save, then *Deploy › Manage deployments › ✏️ › Version: New version ›
Deploy*. The URL stays the same, so `endpoint` never changes. Menu actions and editor runs use the saved code at
once; the web app only changes on a new version. Never use *New deployment* for an update: it makes a new URL.

**From scratch** (only if there is no project yet): at script.google.com, signed in as the team account, create a
standalone project, paste the bundle, optionally set `FOLDER_ID`, run `setup` and approve the permissions. Then
*Deploy › New deployment › Web app*, *Execute as: Me*, *Access: Anyone*, put the `/exec` URL in `endpoint` in
`site/config.js`, rerun the bundle script and paste it again.

| When | Run in the editor |
|---|---|
| First time ever | `setup`: creates the Sheet (in `FOLDER_ID` if set), builds every tab, makes the keys, opens check-ins |
| A new Devcon | Update `site/config.js`, paste the new bundle, deploy a new version, then `newEdition`: a fresh Sheet named for the new edition, new keys, check-ins open. The old Sheet stays as it is |
| Reopen check-ins on this Sheet | `openEvent` |
| After the event | `closeEvent`: visitor actions answer "closed", the Telegram trigger stops, the Telegram and old Ghost properties go, every key changes. Safe to run again |
| A key leaked | `rotateKeys` (all three keys change at once) |
| Telegram bot | `telegramSetup` checks the token and the member lookup, and installs the every-minute trigger; `telegramStop` removes the trigger |

`setup` can be run again to refresh the tabs: it never deletes a tab it doesn't know, and it refuses a Sheet built for
another event. `newEdition` refuses to run until `site/config.js` names a new edition.

Nothing above logs a key or the token. The keys are shown in the Sheet menu *Kleros › Show keys*. `/curate` and
`/staff` never call this backend; the game's own script is set up from `apps-script/staff-desk/README.md`.

## 3. Script properties

Apps Script › Project settings › Script properties.

| Property | What |
|---|---|
| `SHEET_ID` | The Sheet in use. Set by `setup` / `newEdition` |
| `SHEET_EVENT` | The event that Sheet was built for. Set by `setup` / `newEdition`, and by `closeEvent` on a Sheet from older code |
| `FOLDER_ID` | Optional: the Drive folder for new Sheets (else the old Sheet's folder) |
| `EVENT_STATUS` | `open` or `closed`; missing means closed. Set by `setup`, `newEdition`, `openEvent`, `closeEvent` |
| `DASHBOARD_KEY` | The dashboard: leads, merch desk, Hot Lead flag (can also read the research queue) |
| `AGENT_KEY` | Research agents: `queue` and `enrich` |
| `KIOSK_KEY` | Booth tablets opened with `?kiosk=1` |
| `TELEGRAM_BOT_TOKEN` | @KlerosDevconBot's token from @BotFather; then run `telegramSetup`. `closeEvent` removes it |
| `TELEGRAM_GROUP` | Optional: the group to check (default from `telegram.group` in config.js) |
| `TELEGRAM_OFFSET` | Managed by the code. `closeEvent` removes it |
| `ALERT_CHAT_ID` | Optional: a team Telegram chat that hears about new Connect requests (first name, company, pipeline, owner). The bot must be in it |

The token and the keys are secrets: share them only in private messages, never in a channel, a doc or a URL. Old
properties from earlier code (`ADMIN_KEY`, `BLOG_GATE`, `GHOST_WEBHOOK_SECRET`, `GHOST_HOOK_LOG`) are no longer used;
`closeEvent` and `rotateKeys` remove them.

## 4. Order of switching

**Opening:** backend first, then the site.

1. Backend: paste the bundle, deploy a new version, run `newEdition` (or `openEvent` on a Sheet already built for this
   event). The `/exec` URL in a browser now answers `"status":"open"`.
2. Site: set `phase: 'open'` in `site/config.js` and deploy.

The other way round, the open site's check-ins are answered "closed" and dropped, and the page switches to the
thank-you page.

**Closing:** backend first, then the site: `closeEvent`, then deploy `phase: 'closed'`. Steps and the rest of the
wrap-up: `docs/AFTER_THE_EVENT.md`.

## 5. Check

- **`phase: 'closed'`:** the thank-you page with "Follow us on Luma for future events" and every Kleros social; no
  form, no merch, no Curate card. `/connect` shows the same closed card.
- **`phase: 'upcoming'`:** the see-you-soon page with the edition, city and dates; no form.
- **`phase: 'open'`:** on a phone, check in with a name starting with `Test:` and a test address you own (for example
  `you+booth@your-domain`), see the ticket and "Saved", and find the row in *Leads*. Try the Telegram step. On a
  tablet, open `/?kiosk=1`, enter the kiosk key and check in once. Open `/admin` with the dashboard key and find both.
  Then *Kleros › Delete example & test rows*: test rows share your email and would make later check-ins
  *Already claimed*.
- **The game:** its own test guide is in `apps-script/staff-desk/README.md`. Check that a round does not change the
  check-in ticket and adds no row to the booth Sheet.

More detail: `README.md`. Dated notes for each edition: `docs/events/`.
