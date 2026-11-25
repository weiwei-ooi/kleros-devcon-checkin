# After the event: from check-ins to a BD list

Four steps turn the booth's Sheet into one ranked list of people for the BD team. Everything runs locally with
Node (no dependencies) and, for the workbook, Python with `openpyxl`. The scripts reuse `site/config.js` and
`site/matching.js`, so people are keyed and scored by the same rules the booth used.

**Privacy.** The exports and every output hold visitors' contact details. Outputs go to
`.claude/private/post-event/<event>/` by default (git ignores `.claude/`), or to any folder outside the repo; the
scripts refuse anything else inside it and print counts only. Never commit an export, never paste one into a
chat or a ticket, and delete every copy by the date in the privacy notice (`privacy.deleteBy` in config.js).
Research uses public professional information only.

## 0. Export the Sheet

In the booth's Sheet: open **Leads**, *File › Download › Comma-separated values*; do the same for **Hot leads**.
Export the whole tab (the scripts find the header row themselves and keep Sheet row numbers). Exports from before
the refresh (Seniority, no Identity keys) work too.

## 1. People: `people.js`

```bash
node scripts/post-event/people.js --leads ~/Downloads/Leads.csv --hot "$HOME/Downloads/Hot leads.csv"
```

Merges duplicate check-ins into people: rows that share a normalised email, X handle, LinkedIn profile, name +
company, verified Telegram account, or a "Duplicate of" link are one person (the server's own identity keys
when the export has them). Drops `Test:` / `Example:` rows, tickets that aren't `K-…`, the Kleros team
(`--team-domain kleros.io`, repeatable) and, with `--before 2031-03-10`, check-ins from setting up the booth.
Connect requests are attached to their person (by ticket, email or Telegram), or become a person of their own
(`HOT-…`). Writes `people.json` and `summary.json`.

## 2. Research brief: `brief.js`

```bash
node scripts/post-event/brief.js --people .claude/private/post-event/<event>/people.json --batch 15
```

Builds the research queue: students (and, for exports from before the refresh, people whose college name or email
gives them away) and people whose every check-in was already claimed are left out; the rest go Hot first, then
those with a work domain, then by fit score. Writes `research-queue.json`, `batches/batch-NN.json` (no email
addresses or Telegram usernames: company domains and professional profiles only) and `research-brief.md`, the
prompt for the research agents: what Kleros does (focus pipelines from matching.js; Escrow is deprecated), the
rules, the scoring rubric and the exact answer format. `--include-students` queues students last for a light check.

Give each research agent the brief and one batch file; collect their answers as `results.json`
(`{"people": [...], "calibration": {...}}`, or one file per batch). The brief also describes the optional
second review of every "Reach out" and the calibration pass over the whole list.

## 3. Ranking: `rank.js`

Before ranking, check Slack and the BD lead tracker for people Kleros already knows, and list them in a
relationships file. It overrides public research, which can't see existing deals:

```csv
ticket,company,domain,verdict,owner,relationship,why,next_step
K-ABCDEF,,,Already in touch,Sam,"Already integrating the oracle; Sam owns it (example).",,No cold pitch: Sam follows up.
,Agentra (example),,Already in touch,Alex,"Curate integration call last year (example).",,
,,rival.example.com,,Alex,"Known competitor team (example).",,
```

Each line needs a `ticket`, `company` (exact name, case and punctuation ignored) or `domain` (work email or website
domain). `verdict` (optional) is one of Reach out, Already in touch, Worth a look, Nurture, No; `owner` is the
Kleros contact. A JSON array with the same keys works too.

```bash
node scripts/post-event/rank.js --people .claude/private/post-event/<event>/people.json \
  --research results.json --relationships relationships.csv --stamp "2 Apr 2031" --by "Research agents"
```

Applies the second review and calibration, scores everyone (seniority, company, fit and intent from the research,
lowered for low confidence and merch farming) and sorts them: Reach out, Already in touch, Worth a look, Not
researched, Nurture, No (buckets A, B, C). Writes:

- `ranked.json`: one row per person, for `workbook.py`.
- `leads-research-columns.csv`: the 13 Background research columns for every Leads row, in Sheet order: research
  on each person's main row, "Skip" with a note on duplicate, test and team rows and on students, and the Sheet's
  own values where there is nothing new. It prints the range to paste into (for example `Leads!AD3:AP458`):
  select that range's first cell and use *Paste special › Values only*.
- `agent-log.csv`: one row per Leads row written, to append to the **Agent log** tab.
- `rank-summary.json`: counts.

## 4. BD workbook: `workbook.py`

```bash
python3 scripts/post-event/workbook.py .claude/private/post-event/<event>/ranked.json ~/Desktop/"Kleros BD leads.xlsx"
python3 scripts/post-event/workbook.py .claude/private/post-event/<event>/ranked.json ~/Desktop/"Ranked leads.xlsx" --sheet-tab
```

The first is the hand-off for BD: **Read me** (verdicts, counts, the deletion date), **Ranked leads** (Reach out,
Already in touch and Worth a look, best first, with yellow BD owner / Status / Notes columns), **By owner**,
**Connect requests** and **Community and students** (newsletter and community only). The second is one
**Ranked leads** tab with everyone, to import into the booth's Sheet (*File › Import › Insert new sheet*).
Put the workbook in the Kleros Drive, share it inside the team only, and delete it with the rest by the
deletion date.

## Example

A fictional run: 14 Leads rows and 5 Connect requests become 9 people (two duplicate pairs by email and X,
one by Telegram account, one by name + company, one Connect-only person). 8 are queued for research (the
student is left out); after research and a relationships file, the ranking is 2 Reach out, 1 Already in touch,
1 Worth a look, 1 Not researched, 3 Nurture and 1 No. `tests/post-event.test.js` runs exactly this on the files
in `tests/fixtures/` (all "(example)" people).
