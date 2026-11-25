#!/usr/bin/env node
// Step 3: merge the agents' research (and any known Kleros relationships) into one ranking. Writes ranked.json for
// workbook.py, leads-research-columns.csv (the Background research block of every Leads row, to paste back into
// the Sheet in place), agent-log.csv (rows to append to the Agent log tab) and rank-summary.json (counts only).
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./lib');

const USAGE = `node scripts/post-event/rank.js --people DIR/people.json --research results.json [--research more.json]...
    [--relationships relationships.csv] [--out DIR] [--stamp "date"] [--by "who"] [--delete-by "date"]
  --research       the agents' answers ({"people": [...], "calibration": {...}}, see research-brief.md), one file or several
  --relationships  people Kleros already knows (Slack, the BD tracker): CSV or JSON, columns in scripts/post-event/README.md
  --stamp, --by    "Researched at" and "Researched by" in the Leads research columns (default: today, "Post-event research")
  --delete-by      date the BD workbook must be deleted by (default: privacy.deleteBy in site/config.js, same event only)
  --out            default: the folder people.json is in`;
const A = L.args(process.argv.slice(2), USAGE);
if (!A.people || !A.research) L.die(USAGE);
const { C, M } = L.loadSite();
const doc = L.readJson(A.people);
const out = L.outDir(A.out || path.dirname(path.resolve(A.people)), doc.event);
const STAMP = A.stamp || new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const BY = A.by || 'Post-event research';
const isStudent = L.studentOf(doc.layout);

const VERDICTS = ['Reach out', 'Already in touch', 'Worth a look', 'Not researched', 'Nurture', 'No'];
const CONF = { High: 1, Medium: 0.9, Low: 0.75 };

// ---------- research results ----------
const R = new Map(), CAL = new Map();
let calNotes = [];
[].concat(A.research).forEach(f => {
  const res = L.readJson(f);
  (Array.isArray(res) ? res : res.people || []).forEach(r => { if (r && r.id) R.set(String(r.id), r); });
  const cal = !Array.isArray(res) && res.calibration;
  if (cal) {
    (cal.ordered || []).forEach(c => { if (c && c.id && !CAL.has(String(c.id))) CAL.set(String(c.id), { at: CAL.size, c }); });
    if (cal.notes) calNotes.push(cal.notes);
  }
});

// ---------- known relationships ----------
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
let rels = [];
if (A.relationships) {
  const f = A.relationships;
  if (/\.json$/i.test(f)) rels = L.readJson(f);
  else {
    const rows = L.parseCsv(fs.readFileSync(f, 'utf8')).filter(r => r.some(c => c.trim()));
    const head = (rows.shift() || []).map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
    rels = rows.map(r => { const o = {}; head.forEach((h, i) => { o[h] = (r[i] || '').trim(); }); return o; });
  }
  rels.forEach((x, i) => {
    if (!x.ticket && !x.company && !x.domain) L.die('relationships line ' + (i + 2) + ': needs a ticket, company or domain');
    if (x.verdict && VERDICTS.indexOf(x.verdict) < 0) L.die('relationships line ' + (i + 2) + ': unknown verdict ' + JSON.stringify(x.verdict));
  });
}
function relationshipOf(p) {
  const d = x => String(x.domain || '').toLowerCase().replace(/^@/, '');
  return rels.find(x => x.ticket && (p.tickets.indexOf(x.ticket) >= 0 || p.id === x.ticket)) ||
    rels.find(x => d(x) && (p.workDomain === d(x) || p.emailDomains.indexOf(d(x)) >= 0)) ||
    rels.find(x => x.company && p.companies.some(c => norm(c) === norm(x.company))) || null;
}

// ---------- one final record per person ----------
function final(p) {
  const raw = R.get(p.id);
  let r;
  if (raw) {
    r = Object.assign({ sources: [] }, raw);
    const v = r.verify;
    if (v) {
      if (v.final_verdict) r.verdict = v.final_verdict;
      if (v.final_confidence) r.confidence = v.final_confidence;
      if (v.corrected_title) r.verified_title = v.corrected_title;
      if (v.corrected_company_summary) r.company_summary = v.corrected_company_summary;
      if (v.corrected_flag_note) r.flag_note = v.corrected_flag_note;
      r.sources = L.uniq((r.sources || []).concat(v.extra_sources || []));
    }
    const cal = CAL.get(p.id);
    // Unverifiable but not worth a human's time: low confidence already says it.
    if (r.research_status === 'Needs human' && /^(Nurture|No)$/.test(r.verdict) && (!cal || /^(Nurture|No)$/.test(cal.c.verdict))) r.research_status = 'Done';
    // Farming is already in the ranking; keep a Risk flag only where someone may reply to them.
    if (r.flag_type === 'Risk' && !p.connect.length && !/^(Reach out|Worth a look)$/.test(r.verdict)) { r.flag_type = 'None'; r.flag_note = ''; }
    if (cal) {
      r.verdict = cal.c.verdict || r.verdict;
      if (cal.c.why) r.why = cal.c.why;
      if (cal.c.next_step) r.next_step = cal.c.next_step;
    }
  } else if (isStudent(p)) {
    r = { research_status: 'Skip', verdict: 'Nurture', category: 'Student', why: 'Student: community track, not researched.', next_step: 'Newsletter and community calls',
      pipeline: 'Jurors & community', confidence: '', flag_type: 'None', flag_note: '', sources: [] };
  } else {
    r = { research_status: 'Pending', verdict: 'Not researched', category: '', why: '', next_step: '', pipeline: p.auto.pipeline, confidence: '',
      flag_type: '', flag_note: '', sources: [] };
  }
  const k = relationshipOf(p) || {};
  r.relationship = k.relationship || '';
  r.contact = k.owner || '';
  if (k.verdict) r.verdict = k.verdict;
  if (k.why) r.why = k.why;
  if (k.next_step) r.next_step = k.next_step;
  if (r.verdict === 'Already in touch') {
    r.flag_type = 'None'; r.flag_note = '';   // not new outreach: the relationship note says who owns it
    r.relevance = (r.relationship + ' ' + (r.relevance || '')).trim();
  } else if (r.relationship) r.flag_note = (r.relationship + ' ' + (r.flag_note || '')).trim();
  if (VERDICTS.indexOf(r.verdict) < 0) r.verdict = 'Not researched';
  return r;
}

function score(r) {
  if (r.verdict === 'Not researched' || /^(Fake \/ junk|Kleros team)$/.test(r.category || '')) return 0;
  const n = (v, max) => Math.max(0, Math.min(max, Number(v) || 0)) / max;
  let s = n(r.seniority, 3) * 30 + n(r.company, 3) * 30 + n(r.fit, 3) * 30 + n(r.intent, 2) * 10;
  s *= CONF[r.confidence] || 0.75;
  s -= { likely: 10, clear: 25 }[r.farming] || 0;
  return Math.max(0, Math.round(s));
}

const ownerOf = (p, r) => r.contact || (p.connect.find(c => c.owner) || {}).owner ||
  (M.KLEROS_USE_CASES.find(u => u.short === r.pipeline) || {}).owner || p.auto.owner || '';
const connectText = p => {
  const c = p.connect[0];
  if (!c) return p.wantsCall ? 'Asked for a call' : '';
  return 'Yes: ' + [c.topics, c.project, c.link, c.timing].filter(x => x && x.trim()).join(' · ');
};
const BUCKET = { 'Reach out': 'A', 'Already in touch': 'A', 'Worth a look': 'B' };

const recs = doc.people.map(p => { const r = final(p); return { p, r, score: score(r) }; });
recs.sort((a, b) => {
  const va = VERDICTS.indexOf(a.r.verdict), vb = VERDICTS.indexOf(b.r.verdict);
  const ca = CAL.has(a.p.id) && va <= 2 ? CAL.get(a.p.id).at : 1e9, cb = CAL.has(b.p.id) && vb <= 2 ? CAL.get(b.p.id).at : 1e9;
  return va - vb || ca - cb || b.score - a.score || b.p.auto.fitScore - a.p.auto.fitScore || a.p.name.localeCompare(b.p.name);
});

const HEAD = ['Rank', 'Bucket', 'Verdict', 'Score', 'Name', 'Company', 'Verified title', 'Who they are', 'Why', 'Next step', 'Existing Kleros relationship',
  'Kleros contact', 'Owner', 'Pipeline', 'Flag type', 'Confidence', 'Asked to connect', 'Talked to at booth', 'Email', 'Telegram', 'LinkedIn', 'X', 'Ticket',
  'Other check-ins', 'Merch-farming signals', 'Company summary', 'Sources', 'Student', 'Work domain', 'Research status', 'Auto priority', 'Auto fit'];
const rows = recs.map((x, i) => {
  const { p, r } = x;
  // The Flags column is for people a teammate should act on: Reach out picks, and Competitor or Risk.
  const flag = x.flag = r.verdict === 'Reach out' || /^(Competitor|Risk)$/.test(r.flag_type) ? (r.flag_type && r.flag_type !== 'None' ? r.flag_type : 'Partnership') : '';
  return {
    'Rank': i + 1, 'Bucket': BUCKET[r.verdict] || 'C', 'Verdict': r.verdict, 'Score': x.score, 'Name': p.name, 'Company': p.company,
    'Verified title': r.verified_title || '', 'Who they are': r.category || '', 'Why': r.why || '', 'Next step': r.next_step || '',
    'Existing Kleros relationship': r.relationship, 'Kleros contact': r.contact, 'Owner': ownerOf(p, r), 'Pipeline': r.pipeline || p.auto.pipeline,
    'Flag type': flag, 'Confidence': r.confidence || '', 'Asked to connect': connectText(p),
    'Talked to at booth': L.uniq(p.connect.map(c => c.talkedTo)).join('; '),
    'Email': p.contact.email, 'Telegram': p.contact.telegram, 'LinkedIn': p.contact.linkedin, 'X': p.contact.x,
    'Ticket': p.tickets.length ? p.id : '(Connect form only)', 'Other check-ins': p.tickets.filter(t => t !== p.id).join(', '),
    'Merch-farming signals': p.farmSignals.join('; ') || (r.farming && r.farming !== 'none' ? r.farming : ''),
    'Company summary': r.company_summary || '', 'Sources': (r.sources || []).join('; '), 'Student': isStudent(p) ? 'Yes' : '',
    'Work domain': p.workDomain, 'Research status': r.research_status || '', 'Auto priority': p.auto.priority, 'Auto fit': p.auto.fitScore,
    'Connect requests': p.connect,
  };
});

// ---------- the Leads tab's Background research block, row by row ----------
const recOf = new Map(recs.map(x => [x.p.id, x]));
const NOTE = { test: 'Test or example check-in, not a lead.', team: 'Kleros team check-in, not a lead.', before: 'Check-in from before the event (setting up the booth), not a lead.' };
const skipRow = note => ['Skip', STAMP, BY, '', '', '', '', '', '', note, 'None', '', ''];
const ticketsOf = new Map(doc.people.map(p => [p.id, p.tickets.length]));
const block = [], log = [];
const byRow = new Map(doc.rows.map(r => [r.row, r]));
const first = (doc.headerRow || 2) + 1, last = Math.max(first - 1, ...doc.rows.map(r => r.row));
for (let n = first; n <= last; n++) {
  const row = byRow.get(n);
  let vals = null, note = '';
  if (!row) vals = L.RESEARCH_COLS.map(() => '');
  else if (row.skip) { vals = skipRow(NOTE[row.skip] || 'Not a lead.'); note = 'test or team check-in'; }
  else if (row.person && row.ticket !== row.person) {
    vals = skipRow('Duplicate check-in: same person as ' + row.person + ' (' + ticketsOf.get(row.person) + ' check-ins in total). See that row.');
    note = 'duplicate check-in';
  } else {
    const x = recOf.get(row.person);
    const r = x && x.r;
    if (r && (R.has(row.person) || r.relationship)) {
      const flagType = x.flag || 'None';
      const flags = flagType !== 'None' ? (r.flag_note || r.next_step || '') : '';
      vals = [r.research_status || 'Done', STAMP, BY, r.confidence || '', r.verified_title || '', r.company_summary || '', r.company_stage || '',
        r.funding_backers || '', r.ecosystems || '', r.relevance || '', flagType, flags, (r.sources || []).join('; ')];
      note = 'post-event research';
    } else if (r && r.research_status === 'Skip') { vals = skipRow('Student: community track, not researched.'); note = 'student, not researched'; }
    else vals = row.research;   // nothing new: keep what the Sheet has
  }
  block.push(vals.map(L.sheetText));
  if (note) log.push([STAMP, BY, row.ticket, 'enrich', 'Background research columns', note].map(L.sheetText));
}

// ---------- write ----------
const deleteBy = A['delete-by'] || (C.event === doc.event ? C.privacy.deleteBy : '');
if (!deleteBy) console.log('note: site/config.js is for another event now: pass --delete-by with this edition\'s deletion date');
const counts = { verdicts: L.count(rows, r => r.Verdict), buckets: L.count(rows, r => r.Bucket) };
L.writeJson(path.join(out, 'ranked.json'), {
  meta: { event: doc.event, deleteBy, stamp: STAMP, by: BY, built: new Date().toISOString(), matchingVersion: M.MATCHING_VERSION, counts,
    calibrationNotes: calNotes.join(' '), relationships: rels.length },
  head: HEAD, rows,
});
const rc = doc.researchColumns;
let range = '';
if (rc && rc.contiguous && block.length) {
  fs.writeFileSync(path.join(out, 'leads-research-columns.csv'), L.toCsv(block));
  range = 'Leads!' + rc.first + first + ':' + rc.last + last;
} else console.log('note: the export has no contiguous Background research columns, so leads-research-columns.csv was not written');
fs.writeFileSync(path.join(out, 'agent-log.csv'), L.toCsv(log));
const missing = recs.filter(x => x.r.verdict === 'Not researched').length;
const summary = Object.assign({ people: rows.length, researched: R.size, notResearched: missing, leadsRows: block.length, pasteInto: range, agentLogRows: log.length }, counts);
L.writeJson(path.join(out, 'rank-summary.json'), summary);
console.log(JSON.stringify(summary, null, 1));
console.log('wrote ranked.json, ' + (range ? 'leads-research-columns.csv (paste into ' + range + ' with Paste special › Values only), ' : '') +
  'agent-log.csv and rank-summary.json in ' + out);
