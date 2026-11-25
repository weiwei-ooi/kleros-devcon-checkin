# Devcon VIII · Mumbai (3–6 Nov 2026)

Dated notes for this edition. The settings themselves are in `site/config.js`. Numbers are counts only: no names,
emails, handles or tickets. Source: the post-event review of the live Sheet on 25 Nov 2026
(`.claude/dev/post-event-reviews.json`, `.claude/dev/post-event-plan.md`).

## The edition

- **Event:** Devcon VIII, Mumbai, 3–6 Nov 2026, Jio World Centre. Time zone Asia/Kolkata.
- **Booth:** "Trust at Machine Speed", with the footer keywords AI agents · Agent payments · Agentic Court. Two QR
  poster sets in `qr/devcon-viii-mumbai/`: the check-in (`devcon-kleros-qr-*`) and the Curate game
  (`curate-kleros-qr-*`). The ticket showed a Community Hubs card (Legal & Governance, Agentic, Prediction Markets).
- **Focus pipelines:** AI agents, Prediction markets, Enterprise, DeFi curation. Local keywords for Indian exchanges,
  payment companies and the IITs.
- **Backend:** standalone Apps Script project *Kleros Devcon 2026 · Booth Leads Backend*, run as one staff account.
  Web app version **18** during the event. The blog gate (Ghost webhooks) was switched off on 27 Oct; the merch tier
  columns were added mid-way with `addMerchTierColumns`. Its Script properties had `SHEET_ID` but no `SHEET_EVENT`
  until `closeEvent()` runs with this edition's config.
- **Sheet:** *Kleros Devcon 2026 · Booth Leads Database*, in Drive › Devcon 2026 -Master Reference › Kleros Booth
  Check-in · Devcon 2026, shared with kleros.io as Editor. Its Leads tab has the pre-refresh columns (Seniority, no
  Identity keys); the refreshed backend reads it read-only (dashboard, queue, enrich, merch desk). A *Ranked leads* tab
  was added after the event.
- **Telegram:** @KlerosDevconBot, added to t.me/kleros on 26 Oct 2026 and made an admin for member lookups.
- **Blog:** Ghost label *Devcon VIII booth*. The blog box was optional and the booth never waited for the confirm email.
- **Curate game and staff desk:** a separate stack with its own Apps Script, its own sheets and its own bot
  (@KlerosBoothBot). Players verified with Telegram.
- **Source:** the live site was deployed from the Kleros org repo, `kleros/kleros-devcon-checkin`, which also held
  `/curate/` and `/staff/`. The local working folder differed from it.

## Merch stock

| Tier | Needs | Merch (stock) |
|---|---|---|
| Everyone | nothing | Stickers, metallic tattoos (50 A5 sheets) |
| Teal | Check-in | Flip-flops (200) |
| Purple | + joined the Kleros Telegram group, tapped Follow on X and on LinkedIn | Copper bottle (100) or gamcha (100) |
| Gold | + all three Kleros 101 questions right | Kurta (100) |

One item per person, from their tier. PoH charms (50) and PoH tees (50) were left out of the ladder; the Curate game
could use them as substitutes for a tier that ran out. The 28 named kurtas were the team's. The plan was to split the
stock per day (about 25 kurtas and 50 Purple items a day over the four days) and give the tier below when the day's
ran out.

## What happened

- **Rows:** 458 in Leads. 442 real check-ins from 401 people (41 repeat check-ins), 15 internal test rows (24–27 Oct)
  and 1 test row written after the event (25 Nov). An older snapshot said 457 rows and 412 people; use these.
- **By day:** 1 on 2 Nov, 286 on 3 Nov, 151 on 4 Nov, 4 on 5 Nov, none on 6 Nov. Almost everything came on the first
  two days.
- **Peak:** 162 in the 11:00 hour on 3 Nov. Busiest windows: 166 in 60 minutes, 55 in 15, 22 in 5, 7 in one minute.
  4 Nov had 53 in the 09:00 hour.
- **Tiers, best per person:** Gold 217 (54%), Teal 158, Purple 21, none 5.
- **Claims, per row:** 408 Claimed, 27 Already claimed, 7 never got a Claim value.
- **Telegram, per row:** 250 joined, 9 already used, 6 not joined, 177 never started.
- **Quiz:** 261 passed, 155 of them with no wrong pick. X and LinkedIn follows: 309 and 293 taps (not verified).
- **Kiosk:** no check-in came from a kiosk tablet.
- **Merch handed out:** unknown. *Merch given* was never ticked on any row.
- **Connect form:** 30 requests from 29 people, 26 linked to a check-in. *Talked to at the booth* was blank on 21 and
  the follow-up owner on all 30.
- **Research:** all 401 people were researched; confidence was Low for 299 (75%).
- **Final verdicts:** 4 Reach out, 4 Already in touch, 17 Worth a look, 339 Nurture, 37 No. The 25 in the first three
  (6.2%) are "good leads" below. A BD workbook was made from them.

## Lessons

Each lesson, its numbers, and what the refresh after this edition changed.

| Lesson | Numbers | Changed |
|---|---|---|
| "One merch per person" relied on what the visitor controls | 23 people made 64 check-ins with 44 emails. The email and Telegram checks blocked 27 (18 and 9). 12 extra tier tickets got through for 9 people (8 Teal, 3 Gold, 1 Purple), all with a new email. The client id caught none | Identity keys on the server |
| Which signals catch a repeat | Normalised email, X, LinkedIn, full name + company and Telegram ID together: 41 of 41 repeats, 6 false hits, all 12 leaked tickets stopped. Name + company alone: 30, no false hit. First name + role: 15 false hits | Email blocks; X, LinkedIn and name + company send the visitor to *Check at booth*; first name is never used |
| Repeats were mostly lost tickets | 27 of 41 came within 10 minutes, 10 the next day: visitors switching between the QR scanner's browser, Telegram and Chrome | Not yet: a "get my ticket back" link is still open |
| Kiosk mode was open to anyone | No row came from a kiosk, but anyone adding `?kiosk=1` skipped the claim check and could get a fresh Teal every 12 s; the shared tablet's autofill offered earlier visitors' details | Kiosk key checked by the server, same identity check, autocomplete off |
| Email typos | 7 of 442 rows (1.6%) used a domain that can't receive email; 3 of them ticked the blog | "Did you mean …?" and refused endings |
| Students were not leads | 192 said they were students; none became a good lead. Leaving them out keeps all 25 good leads in 209 of 401 people | Student path, Community track, no research |
| Job level was inflated | Of 88 "Founder / C-suite", 13 (15%) were founders or executives. 190 of 401 role and level pairs came from the page's auto-fill | One role question with team size; a founder counts only with a team of 2+ |
| The Company field | 121 of 442 values (27%) were not companies; 47 said "Independent", which the placeholder suggested | New placeholder, short and placeholder values refused, a website field |
| A work email is the best signal | 30.4% of work-domain people were good leads against 3.1% (lift 4.9): 14 of the 25 | Work domain in matching, on the dashboard and first in research |
| Free text | "Kleros use case idea" was blank on 61% of rows, "Working on" on 54%. A "Working on" of 40+ characters had lift 2.6 | One "What are you building?" with a nudge |
| Typed handles | 32 of 200 LinkedIn entries were unusable; 22 of 155 typed Telegram handles differed from the verified account | LinkedIn and X checked on the page; Telegram only from the bot |
| Interests | AI agents was ticked on 71% of rows, and its pipeline's good rate (5.5%) was below the 6.2% base | One required main focus |
| Research everyone vs research in order | Priority Hot flagged 121 people (30%) with 20 of the 25 good leads; with the work-email rule, 23 of 25 in 138 people. Yet all 401 were researched | Queue in order: Hot, work domain, fit score |
| Tiers rewarded effort, not fit | Gold went to 54% of people and was a worse signal (4.6% good against 8.2%); 104 of the 217 were students. 34 did X, LinkedIn and the quiz but skipped Telegram and stayed Teal | The ladder comes from config; which tiers to run is the owner's call |
| The Connect form | 22 of the 25 good leads never used it; nobody got an owner | Staff dropdown, timing and link required, owner from the pipeline, team alert, Hot Lead button |
| Peak load | 55 check-ins in 15 minutes; Telegram calls held the one lock; a check-in write took 10.7 s in the 27 Oct live test | Telegram calls outside the lock, shorter locks, a 50-check-in burst test |
| Nothing closed by itself | On 25 Nov the site still showed the form and the web app still took check-ins (the 25 Nov test row). A preview copy posted to the same backend, the Telegram trigger could still run, Ghost webhooks still sent every blog member's email to the script, one 13-character admin key had never changed and travelled in URLs, and `setup()` would have deleted unknown tabs | Phases, `closeEvent()`, separate keys in POST bodies, `rotateKeys()`, `setup()` keeps tabs, Ghost webhook removed |
| Phones remembered last year | The saved ticket was not tied to the event, so a returning visitor would see last year's ticket and could not check in | Saved data tied to the event |
| One person, one copy | The backend ran as one staff account; the tests lived outside the repo | Tests in `tests/`; keep the backend on a team account |

## Research schedule

During the event, research agents ran every 2–3 hours from 09:00 to 20:00 Mumbai time, plus once each evening for the
day's remaining queue, 25 leads a run, Hot leads first.

## Closing steps (owner only)

1. Diff the Kleros org repo against this refresh and merge, so one tree holds everything, `/curate/` and `/staff/`
   included. Don't deploy from anywhere else.
2. Paste the refreshed bundle (`bash scripts/apps-script-bundle.sh | pbcopy`) into the live project and deploy a new
   version. `EVENT_STATUS` is missing, which means closed, so visitor writes stop at once.
3. Run `closeEvent()` with this edition's `site/config.js`: it stops the Telegram trigger, removes the Telegram,
   Ghost and `ADMIN_KEY` properties, sets `SHEET_EVENT`, marks the event closed and rotates the keys.
4. Hand the new dashboard key to BD from *Kleros › Show keys*.
5. `/revoke` the bot token in @BotFather, and have a group admin demote or remove @KlerosDevconBot in t.me/kleros.
6. Ghost admin › Settings › Integrations › *Devcon booth*: delete both webhooks (*Member added*, *Member edited*).
7. Deploy the site with `phase: 'closed'` (the thank-you page).
8. Delete the preview copy at kleros-devcon.pages.dev.
9. Ask the Curate game's owner to close its stack: web app, trigger, @KlerosBoothBot token, and its sheets under the
   same deletion date.
10. Find out who wrote the 25 Nov test row, then remove it and the 15 test rows from 24–27 Oct. First check that the
    *Ranked leads* tab looks rows up by ticket, not by position; if by position, mark the rows Skip instead.
11. Clear the site data for devcon.kleros.io on the booth tablets and staff phones.
12. Archive the web app once BD no longer needs `/admin`.

## Delete by 6 Nov 2027

The privacy notice promised deletion 12 months after Devcon (`privacy.deleteBy`). Put "Delete Devcon VIII booth data"
in the team calendar for 1 Nov 2027 with a named owner. Delete every copy:

- the Sheet *Kleros Devcon 2026 · Booth Leads Database* (Leads, Hot leads, Agent log, Ranked leads) and its Drive
  folder, with any CSV export or copy saved there;
- the Curate game's badge list and contacts sheets (their owner);
- the BD workbook (*Kleros Devcon 2026 - BD leads.xlsx*) wherever it was saved, and the copy shared on Slack;
- `.claude/private/post-devcon/` (the ranked workbook, research results, agent log, research export, ranked and
  summary JSON) and any `.claude/private/post-event/*` output;
- `Kleros Devcon Leads Database.xlsx` at the folder root (gitignored, never committed; check what it holds);
- CSV exports downloaded from `/admin`, and Leads or Hot leads CSVs saved anywhere else;
- handover zips in `dist/` and `Kleros Devcon check-in.zip` at the root, if they hold exports;
- now, not later: the raw Sheet exports the review session saved under this project's Claude session folder
  (`tool-results/`), and its scratch analysis script.

Blog subscribers stay with Ghost until they unsubscribe (members labelled *Devcon VIII booth*). In the Sheet,
*Newsletter = Yes* only means the box was ticked. Write here the date each copy was deleted.
