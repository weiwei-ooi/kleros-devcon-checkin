# After the event

From the last check-in to the day the data is deleted. Close first, then turn the check-ins into a ranked list for
BD, check who Kleros already knows, hand it over, and delete every copy by `privacy.deleteBy`.

## 1. Close, the day the booth closes

In this order:

1. **Backend.** In the Apps Script editor, run `closeEvent()` while the bundle still holds this edition's
   `site/config.js` (don't paste next year's config yet). It:
   - deletes every `telegramTick` trigger;
   - removes `TELEGRAM_BOT_TOKEN` and `TELEGRAM_OFFSET`, and the old `GHOST_WEBHOOK_SECRET`, `GHOST_HOOK_LOG`,
     `BLOG_GATE` and `ADMIN_KEY` if present;
   - records `SHEET_EVENT` on a Sheet built by older code, so `newEdition()` can tell next year;
   - sets `EVENT_STATUS = closed` and rotates the dashboard, agent and kiosk keys.

   It logs counts and property names only, never a value, and is safe to run again. From then on check-in, verify,
   connect and kiosk answer "closed" and write nothing; pages still holding a queue drop it. The dashboard, the
   research queue and `enrich` keep working with the new keys.
2. **Telegram.** In @BotFather, `/revoke` the bot's token. Ask a group admin to demote the bot in the Kleros group, or
   remove it.
3. **Site.** Set `phase: 'closed'` and deploy. The posters now lead to the thank-you page.
4. **Keys.** *Kleros › Show keys*: send the new dashboard key to BD, and the research key to whoever still runs
   research. The old keys no longer work.
5. **Devices.** Clear the site data for devcon.kleros.io on the booth tablets and staff phones (it holds the kiosk
   key for the session and the browser's autofill of visitors' details).
6. **Curate game and staff desk.** Their owner closes them (`apps-script/staff-desk/README.md`, *Runbook*).
7. **Other copies.** Take down any preview copy of the site on another host.
8. **Later**, once BD no longer needs `/admin`: *Deploy › Manage deployments › Archive*. Archiving does not stop
   time-driven triggers; `closeEvent` already did.

Ghost keeps the blog subscribers; nothing to do there. If an old Ghost webhook to the backend still exists (Ghost
admin › Settings › Integrations), delete it.

## 2. Export the Sheet

Open the edition's Sheet. For **Leads** and then **Hot leads**: *File › Download › Comma-separated values*, whole
tab. Save the files in a private folder outside the repo, or under `.claude/private/` (git ignores it). Never commit
an export, paste one into a chat or attach it to a ticket. `Test:` and example rows can stay: the pipeline drops them.

## 3. The post-event pipeline

`scripts/post-event/` turns the exports into one ranked list of people, with the same identity keys and matching
rules the booth used. Outputs go to `.claude/private/post-event/<event>/` by default; the scripts refuse any other
folder inside the repo and print counts only. Run it while `site/config.js` still describes this edition (later,
`rank.js` needs `--delete-by` with this edition's date). Full options: `scripts/post-event/README.md`.

1. **People.** Merge duplicate check-ins (same normalised email, X, LinkedIn, name and company, Telegram account, or a
   *Duplicate of* link) into one person each, and attach the Connect requests:

   ```bash
   node scripts/post-event/people.js --leads ~/Downloads/Leads.csv --hot ~/Downloads/"Hot leads.csv" --team-domain kleros.io
   ```

   Add `--before YYYY-MM-DD` to drop check-ins made while setting up the booth.
2. **Research brief.** Build the queue (Hot first, then a work domain, then fit score; students and Already claimed
   left out) and the batch files for the agents:

   ```bash
   node scripts/post-event/brief.js --people .claude/private/post-event/<event>/people.json --batch 15
   ```

   Give each research agent `research-brief.md` and one batch file, and collect their answers as `results.json` in
   the same folder. Batches hold company domains and professional profiles only, never email addresses or Telegram
   usernames.
3. **Relationships.** Before ranking, check who Kleros already knows (next section) and write it in
   `relationships.csv`, in the same folder.
4. **Ranking.**

   ```bash
   d=".claude/private/post-event/<event>"   # the folder people.js printed
   node scripts/post-event/rank.js --people $d/people.json --research $d/results.json \
     --relationships $d/relationships.csv --stamp "<today>" --by "Research agents"
   ```

   It writes `ranked.json`, `leads-research-columns.csv` (paste it into Leads at the range it prints, with *Paste
   special › Values only*), `agent-log.csv` (append it to *Agent log*) and `rank-summary.json` (counts).
5. **Workbook.**

   ```bash
   python3 scripts/post-event/workbook.py $d/ranked.json ~/Desktop/"Kleros BD leads.xlsx"
   python3 scripts/post-event/workbook.py $d/ranked.json ~/Desktop/"Ranked leads.xlsx" --sheet-tab
   ```

   The first is the BD hand-off. The second is one *Ranked leads* tab to import into the Sheet (*File › Import ›
   Insert new sheet*). The workbook refuses to write inside the repo, except under `.claude/private/`.

### Check existing relationships first

Public research can't see the deals, intros and calls the team already has. Before anyone is called a new lead:

- For every person the research marks *Reach out* or *Worth a look*, and every Connect request, search Slack (the
  company name, its domain, the person's name) and the BD lead tracker.
- Anyone Kleros already knows gets a line in `relationships.csv`: their `ticket`, or the `company` or `domain`; the
  `verdict` (usually *Already in touch*); the `owner` (the Kleros person who holds the relationship); what the
  `relationship` is; and the `next_step`. Known competitors get a line too.
- `rank.js` applies the file over the research, so these people show as *Already in touch* with their owner, not as
  cold leads.
- Search; don't post the list in Slack. The file names people: keep it with the other outputs and delete it with
  them.

## 4. BD hand-off

- Upload the BD workbook to the edition's folder in the Kleros Drive, share it inside the team only, and send the
  link, not the file. Delete the local copies once it is uploaded.
- Its *Read me* tab explains the verdicts and the counts and gives the deletion date. *Ranked leads* has *Reach out*,
  *Already in touch* and *Worth a look*, best first, with BD owner, Status and Notes columns for BD to fill. *By
  owner*, *Connect requests* and *Community and students* (newsletter and community only, no BD outreach) follow.
- Agree with BD on one named owner for each *Reach out* and when the first contact goes out. Connect requests come
  first: those people asked for it. For *Already in touch*, the existing owner follows up; no cold pitch.
- BD records outcomes in Status and Notes, so next year can see which leads turned into something.

## 5. Delete the data by `privacy.deleteBy`

The privacy notice promises deletion 12 months after the event (`privacy.deleteBy` in `site/config.js`). Blog
subscribers stay with Ghost until they unsubscribe; everything else goes.

- Put the date in the team calendar with a named owner, with a reminder a couple of weeks before.
- List every copy in `docs/events/<edition>.md` as it is made, so the list is complete on the day.
- On the day, delete:
  - the edition's Sheet (Leads, Hot leads, Agent log, Ranked leads and any tab the team added), then the Sheet itself
    and any export saved in its Drive folder;
  - the BD workbooks, in Drive, on laptops, and any copy sent by Slack or email;
  - the pipeline outputs: `.claude/private/post-event/<event>/` (people, queue, batches, results, relationships,
    ranking, CSVs) and any other folder used;
  - CSV exports: the Sheet downloads and the dashboard's `kleros-<event>-leads-<date>.csv` files;
  - handover zips or archives that include an export, and research or AI session files that hold Sheet data;
  - the Curate game's sheets (their owner, under the game's own notice).
- The Apps Script project and the repo hold no visitor data and stay.
- Write the date it was done in `docs/events/<edition>.md`.

**Requests before the date.** Someone asks to be removed: delete their rows in Leads and Hot leads and the Agent log
rows for their ticket, remove them from every output and workbook, and from Ghost if they ask. Research agents treat
a missing row as a removal. Answer from `privacy.contact`.

## 6. Notes for next year

Fill in `docs/events/<edition>.md`: dates, what was deployed, stock and what ran out, the numbers from `summary.json`
and `rank-summary.json` (counts only: no names, emails, handles or tickets), the lessons, the data copies and the
deletion date.
