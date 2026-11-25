"""Step 4: the BD hand-off workbook from ranked.json (built by rank.js).

    python3 scripts/post-event/workbook.py ranked.json "BD leads.xlsx"
    python3 scripts/post-event/workbook.py ranked.json "Ranked leads.xlsx" --sheet-tab

Tabs: Read me (what the verdicts mean, counts, the deletion date), Ranked leads (Reach out, Already in touch and
Worth a look, best first, with yellow BD owner / Status / Notes columns for the team), By owner (the same people
by Kleros owner), Connect requests (everyone who filled the Connect form) and Community and students (everyone
else: newsletter and community only). With --sheet-tab, one "Ranked leads" tab with everyone, to import into the
Leads Sheet (File > Import > Insert new sheet).

The workbook holds visitors' contact details: keep it in the Kleros Drive, share it inside the team only, and
delete it by the date on the Read me tab. Text that could run as a formula is stored as plain text.
Needs: pip install openpyxl
"""
import json
import os
import re
import sys

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FONT, PURPLE, WHITE = "Arial", "4D00B4", "FFFFFF"
INPUT = PatternFill("solid", fgColor="FFF59D")           # cells the BD team fills in
FILLS = {"Reach out": ("FFD6E0", "9B0034"), "Already in touch": ("E3ECFF", "1F3A93"), "Worth a look": ("FFF1CC", "7A5200"),
         "Not researched": ("F1F1F4", "55565A"), "Nurture": ("E6F7F4", "0B6B5C"), "No": ("F1F1F4", "55565A")}
TOP = ("Reach out", "Already in touch", "Worth a look")
STATUS = ["New", "Contacted", "Call booked", "In discussion", "Integrating", "Not a fit"]
WIDTHS = {"Rank": 6, "Bucket": 7, "Verdict": 15, "Score": 7, "Name": 22, "Company": 22, "Verified title": 26, "Who they are": 16, "Why": 55,
          "Next step": 45, "Existing Kleros relationship": 40, "Kleros contact": 13, "Owner": 16, "Pipeline": 16, "Flag type": 15,
          "Confidence": 11, "Asked to connect": 40, "Talked to at booth": 14, "Email": 30, "Telegram": 18, "LinkedIn": 32, "X": 18,
          "Ticket": 16, "Other check-ins": 18, "Merch-farming signals": 30, "Company summary": 55, "Sources": 45, "BD owner": 14,
          "Status": 14, "Notes": 30, "Their project": 40, "Project link": 28, "Timing": 16, "Sent at": 18}
WRAP = {"Why", "Next step", "Existing Kleros relationship", "Asked to connect", "Company summary", "Verified title", "Their project"}


def font(**k):
    return Font(name=FONT, **k)


def put(ws, row, col, value):
    """One cell; visitor text that a spreadsheet would run as a formula stays text."""
    if isinstance(value, (list, dict)):
        value = json.dumps(value, ensure_ascii=False)
    if isinstance(value, str):
        value = value.replace("\r", " ").replace("\n", " ").strip() or None
    c = ws.cell(row=row, column=col, value=value)
    if isinstance(value, str) and re.match(r"[=+\-@\t]", value):
        c.data_type = "s"
        c.quotePrefix = True
    return c


def table(ws, cols, data, inputs=()):
    """Header in row 1, data from row 2, frozen, filtered, verdict colours, yellow input columns."""
    for j, h in enumerate(cols, 1):
        c = put(ws, 1, j, h)
        c.font = font(bold=True, color=WHITE)
        c.fill = PatternFill("solid", fgColor=PURPLE)
        c.alignment = Alignment(vertical="center", wrap_text=True)
    ws.row_dimensions[1].height = 30
    for i, d in enumerate(data, 2):
        for j, h in enumerate(cols, 1):
            c = put(ws, i, j, d.get(h, ""))
            c.font = font()
            c.alignment = Alignment(vertical="top", wrap_text=h in WRAP)
            if h in inputs:
                c.fill = INPUT
        if "Verdict" in cols:
            v = ws.cell(row=i, column=cols.index("Verdict") + 1)
            bg, fg = FILLS.get(v.value, (WHITE, "000000"))
            v.fill = PatternFill("solid", fgColor=bg)
            v.font = font(bold=True, color=fg)
    for j, h in enumerate(cols, 1):
        ws.column_dimensions[get_column_letter(j)].width = WIDTHS.get(h, 16)
    ws.freeze_panes = "E2" if len(cols) > 4 else "A2"
    ws.auto_filter.ref = "A1:%s%d" % (get_column_letter(len(cols)), max(ws.max_row, 1))
    if "Status" in inputs and data:
        dv = DataValidation(type="list", formula1='"%s"' % ",".join(STATUS), allow_blank=True)
        ws.add_data_validation(dv)
        letter = get_column_letter(cols.index("Status") + 1)
        dv.add("%s2:%s%d" % (letter, letter, len(data) + 1))


def readme(ws, meta, rows):
    count = {v: sum(1 for r in rows if r["Verdict"] == v) for v in FILLS}
    top = sum(count[v] for v in TOP)
    lines = [
        ("Kleros at %s: booth leads for BD" % meta.get("event", "Devcon"), "title"),
        ("Internal to Kleros: this file holds visitors' contact details. Keep it in the Kleros Drive, don't forward it outside the team, "
         "and delete it by %s, as the booth's privacy notice promises." % (meta.get("deleteBy") or "the date in the booth's privacy notice"), "note"),
        ("", ""),
        ("What this is", "h"),
        ("%d people (duplicate check-ins merged, team and test entries removed). Researched from public professional sources "
         "(company sites, LinkedIn headlines, GitHub, press, conference pages); ranked %s." % (len(rows), meta.get("stamp", "")), ""),
        ("Score (0-100): seniority, company, Kleros fit and intent from the research, lowered for low confidence or merch farming.", ""),
        ("", ""),
        ("Verdicts", "h"),
        ("Reach out (%d): worth a teammate's time in the next few weeks: confirmed person, real organisation, concrete Kleros fit." % count["Reach out"], "Reach out"),
        ("Already in touch (%d): an existing Kleros relationship. Coordinate with the Kleros contact named; no cold pitch." % count["Already in touch"], "Already in touch"),
        ("Worth a look (%d): plausible but unconfirmed, or real with a weaker fit. Do the quick check in Next step first." % count["Worth a look"], "Worth a look"),
        ("Not researched (%d): not looked at yet." % count["Not researched"], "Not researched"),
        ("Nurture (%d): real people with no near-term business value, mostly students and individual developers. Newsletter and community." % count["Nurture"], "Nurture"),
        ("No (%d): fake, junk or pure merch-farming entries." % count["No"], "No"),
        ("", ""),
        ("Tabs", "h"),
        ("Ranked leads: the %d Reach out / Already in touch / Worth a look people, best first, with the pitch and contact details." % top, ""),
        ("By owner: the same people grouped by the Kleros owner suggested for them.", ""),
        ("Connect requests: everyone who filled \"Connect with the Kleros team\" at the booth, whatever their verdict.", ""),
        ("Community and students: everyone else, for newsletter and community only.", ""),
        ("Yellow columns (BD owner, Status, Notes) are for the BD team. Status has a dropdown.", "input"),
        ("", ""),
        ("Notes", "h"),
        ("Titles with Low confidence could not be confirmed publicly: check before relying on them.", ""),
        ("Remove a person everywhere if they ask to be deleted.", ""),
    ]
    if meta.get("calibrationNotes"):
        lines.append(("Patterns: " + meta["calibrationNotes"], ""))
    for i, (text, kind) in enumerate(lines, 1):
        c = put(ws, i, 1, text)
        c.alignment = Alignment(wrap_text=True, vertical="top")
        if kind == "title":
            c.font = font(bold=True, size=14, color=PURPLE)
        elif kind == "h":
            c.font = font(bold=True, size=11, color=PURPLE)
        elif kind == "note":
            c.font = font(italic=True, color="55565A")
        elif kind in FILLS:
            bg, fg = FILLS[kind]
            c.fill = PatternFill("solid", fgColor=bg)
            c.font = font(bold=True, color=fg)
        elif kind == "input":
            c.fill = INPUT
            c.font = font()
        else:
            c.font = font()
    ws.column_dimensions["A"].width = 130
    ws.sheet_view.showGridLines = False


LEAD_COLS = ["Rank", "Verdict", "Name", "Company", "Verified title", "Pipeline", "Why", "Next step", "Existing Kleros relationship", "Kleros contact",
             "Owner", "Asked to connect", "Talked to at booth", "Email", "Telegram", "LinkedIn", "X", "Confidence", "Score", "Company summary", "Sources",
             "BD owner", "Status", "Notes", "Ticket"]
REST_COLS = ["Rank", "Verdict", "Score", "Name", "Company", "Who they are", "Student", "Pipeline", "Why", "Email", "Telegram", "LinkedIn", "X",
             "Merch-farming signals", "Ticket"]
CONNECT_COLS = ["Rank", "Verdict", "Name", "Company", "Owner", "Sent at", "Their project", "Project link", "Timing", "Talked to at booth", "Email",
                "Telegram", "LinkedIn", "Ticket"]


def main(argv):
    if len(argv) < 2 or argv[0].startswith("-"):
        sys.exit(__doc__)
    src, out, sheet_tab = argv[0], os.path.abspath(argv[1]), "--sheet-tab" in argv[2:]
    rel, private = os.path.relpath(out, REPO), os.path.relpath(out, os.path.join(REPO, ".claude", "private"))
    if not rel.startswith("..") and private.startswith(".."):
        sys.exit("Refusing to write visitor data inside the repo (%s). Use a folder outside it, or under .claude/private/." % rel)
    with open(src, encoding="utf-8") as f:
        doc = json.load(f)
    meta, rows, head = doc.get("meta", {}), doc["rows"], doc["head"]
    wb = Workbook()
    if sheet_tab:
        ws = wb.active
        ws.title = "Ranked leads"
        table(ws, [h for h in head], rows)
    else:
        readme(wb.active, meta, rows)
        wb.active.title = "Read me"
        top = [r for r in rows if r["Verdict"] in TOP]
        table(wb.create_sheet("Ranked leads"), LEAD_COLS, top, inputs=("BD owner", "Status", "Notes"))
        by_owner = sorted(top, key=lambda r: ((r.get("Kleros contact") or r.get("Owner") or "~").lower(), r["Rank"]))
        table(wb.create_sheet("By owner"), ["Owner"] + [c for c in LEAD_COLS if c != "Owner"],
              [dict(r, Owner=r.get("Kleros contact") or r.get("Owner") or "") for r in by_owner], inputs=("BD owner", "Status", "Notes"))
        connect = []
        for r in rows:
            for c in r.get("Connect requests") or []:
                connect.append(dict(r, **{"Sent at": c.get("sentAt", ""), "Their project": c.get("project", ""), "Project link": c.get("link", ""),
                                          "Timing": c.get("timing", ""), "Talked to at booth": c.get("talkedTo", "")}))
        table(wb.create_sheet("Connect requests"), CONNECT_COLS, connect)
        table(wb.create_sheet("Community and students"), REST_COLS, [r for r in rows if r["Verdict"] not in TOP])
        wb.active = 1
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    wb.save(out)
    print("saved %s: %d people%s" % (out, len(rows), "" if sheet_tab else ", %d in Ranked leads" % sum(1 for r in rows if r["Verdict"] in TOP)))


if __name__ == "__main__":
    main(sys.argv[1:])
