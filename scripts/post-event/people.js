#!/usr/bin/env node
// Step 1 after the event: merge duplicate check-ins into people. Reads a CSV export of the Leads tab (either
// layout: before or after the refresh) and, optionally, of the Hot leads tab. Writes people.json (one record
// per person, plus every Leads row and which person it belongs to) and summary.json (counts only).
'use strict';
const path = require('path');
const L = require('./lib');

const USAGE = `node scripts/post-event/people.js --leads Leads.csv [--hot "Hot leads.csv"] [--out DIR]
    [--team-domain kleros.io]... [--before YYYY-MM-DD]
  --team-domain  email domains of the Kleros team (their check-ins are tests, not leads); default kleros.io
  --before       check-ins before this date are tests from setting up the booth
  --out          default .claude/private/post-event/<event>/ (never elsewhere inside the repo)`;
const A = L.args(process.argv.slice(2), USAGE);
if (!A.leads) L.die(USAGE);
const { C, M } = L.loadSite();
const team = [].concat(A['team-domain'] || 'kleros.io').map(d => String(d).toLowerCase().replace(/^@/, ''));
const before = A.before ? new Date(A.before) : null;

const leads = L.readTable(A.leads, ['Ticket', 'Client ID']);
const H = leads.headers;
const layout = H.indexOf('Identity keys') >= 0 || H.indexOf('Team size') >= 0 ? 'refresh' : 'pre-refresh';
const g = (r, h) => (r[h] == null ? '' : String(r[h]).trim());
const isStudent = r => g(r, 'Student') === 'Yes' || g(r, 'Role') === 'Student' || /^Student/.test(g(r, 'Seniority'));
// Last edition had no student question: a college name or email domain hints at one.
const studentHint = r => isStudent(r) || /\b(university|college|institute|school|iit|nit|polytechnic)\b/i.test(g(r, 'Company')) ||
  /\.(edu|ac)(\.[a-z]{2})?$/.test(g(r, 'Email').toLowerCase().split('@')[1] || '');

// ---------- which rows are leads ----------
const rows = leads.rows.filter(r => g(r, 'Ticket') || g(r, 'Client ID') || g(r, 'Name'));
const skipOf = r => {
  const name = g(r, 'Name');
  if (!/^K-/.test(g(r, 'Ticket')) || /^(test|example):/i.test(name) || g(r, 'Source') === 'example') return 'test';
  const domain = (g(r, 'Email').toLowerCase().split('@')[1] || '');
  if (team.indexOf(domain) >= 0) return 'team';
  const at = new Date(g(r, 'Checked in at'));
  if (before && !isNaN(at) && at < before) return 'before';
  return '';
};
rows.forEach(r => { r._skip = skipOf(r); });
const kept = rows.filter(r => !r._skip);

// ---------- identity keys, then union-find ----------
const parent = new Map();
const find = x => { if (!parent.has(x)) parent.set(x, x); while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent.set(ra, rb); };
const keysOf = r => {
  const stored = g(r, 'Identity keys').split(/\s+/).filter(Boolean);
  const keys = stored.length ? stored : M.identityKeys({ email: g(r, 'Email'), x: g(r, 'X'), linkedin: g(r, 'LinkedIn'), name: g(r, 'Name'),
    company: g(r, 'Company'), student: isStudent(r), university: g(r, 'Company') });
  const tg = g(r, 'Telegram ID');
  if (tg && keys.indexOf('t:' + tg) < 0) keys.push('t:' + tg);
  return keys;
};
kept.forEach(r => {
  const me = 'k:' + g(r, 'Ticket');
  find(me);
  keysOf(r).forEach(k => union(me, k));
  if (g(r, 'Duplicate of')) union(me, 'k:' + g(r, 'Duplicate of'));
});
const groups = new Map();
kept.forEach(r => { const root = find('k:' + g(r, 'Ticket')); if (!groups.has(root)) groups.set(root, []); groups.get(root).push(r); });

// ---------- people ----------
const freeDomain = d => !d || M.FREE_EMAIL_DOMAINS.indexOf(d) >= 0;
const claimRank = r => ({ Claimed: 0, 'Check at booth': 1 })[g(r, 'Claim')] ?? 2;
const tierRank = name => (C.merch.tiers.map(t => t.name).indexOf(name));
function person(rs) {
  rs.sort((a, b) => a._row - b._row);
  const p0 = rs.slice().sort((a, b) => claimRank(a) - claimRank(b) || a._row - b._row)[0];
  const emails = L.uniq(rs.map(r => g(r, 'Email').toLowerCase()));
  const student = rs.some(isStudent);
  const wantsCall = rs.some(r => g(r, 'Wants call') === 'Yes');
  const tiers = rs.map(r => g(r, 'Tier')).filter(Boolean).sort((a, b) => tierRank(b) - tierRank(a));
  const working = L.uniq([].concat(...rs.map(r => [g(r, 'Working on'), g(r, 'Kleros use case idea'), g(r, 'Other interest')])));
  const p = {
    id: g(p0, 'Ticket'), tickets: rs.map(r => g(r, 'Ticket')), rows: rs.map(r => r._row),
    name: g(p0, 'Name'), company: g(p0, 'Company'), role: g(p0, 'Role'), teamSize: g(p0, 'Team size'), seniority: g(p0, 'Seniority'),
    names: L.uniq(rs.map(r => g(r, 'Name'))), companies: L.uniq(rs.map(r => g(r, 'Company'))), roles: L.uniq(rs.map(r => g(r, 'Role'))),
    student, studentHint: student || rs.some(studentHint), gradYear: g(p0, 'Graduation year'),
    emailDomains: L.uniq(emails.map(e => e.split('@')[1]).filter(d => !freeDomain(d))),
    website: L.uniq(rs.map(r => g(r, 'Website')))[0] || '',
    workDomain: L.uniq(rs.map(r => M.workDomain(g(r, 'Email'), g(r, 'Website'))))[0] || '',
    linkedin: L.uniq(rs.map(r => g(r, 'LinkedIn'))), x: L.uniq(rs.map(r => g(r, 'X'))),
    focus: g(p0, 'Main focus'), interests: L.uniq(rs.map(r => g(r, 'Interests'))), workingOn: working,
    wantsCall, newsletter: rs.some(r => /^(Yes|Confirmed)$/.test(g(r, 'Newsletter'))), checkedIn: g(p0, 'Checked in at'), tier: tiers[0] || '',
    claims: { claimed: rs.filter(r => g(r, 'Claim') === 'Claimed').length, alreadyClaimed: rs.filter(r => g(r, 'Claim') === 'Already claimed').length,
      checkAtBooth: rs.filter(r => g(r, 'Claim') === 'Check at booth').length },
    connect: [],
    contact: { email: g(p0, 'Email'), emails, telegram: g(p0, 'Telegram account') || g(p0, 'Telegram'), linkedin: g(p0, 'LinkedIn'), x: g(p0, 'X') },
  };
  p.allAlreadyClaimed = p.claims.alreadyClaimed === rs.length;
  return p;
}
const people = [...groups.values()].map(person);

// ---------- Connect requests (Hot leads tab) ----------
let hotRows = [];
if (A.hot) hotRows = L.readTable(A.hot, ['Name', 'Request ID']).rows.filter(r => g(r, 'Request ID') || g(r, 'Name'));
const byTicket = new Map(), byEmail = new Map(), byTg = new Map();
people.forEach(p => {
  p.tickets.forEach(t => byTicket.set(t, p));
  p.contact.emails.forEach(e => { const n = M.normEmail(e); if (n) byEmail.set(n, p); });
  if (p.contact.telegram) byTg.set(p.contact.telegram.toLowerCase().replace(/^@/, ''), p);
});
const seenRid = new Set();
let connectOnly = 0, linked = 0;
hotRows.forEach(h => {
  const rid = g(h, 'Request ID');
  if (rid && seenRid.has(rid)) return;
  seenRid.add(rid);
  if (/^(test|example):/i.test(g(h, 'Name')) || team.indexOf((g(h, 'Email').toLowerCase().split('@')[1] || '')) >= 0) return;
  const entry = { sentAt: g(h, 'Sent at'), topics: g(h, 'Wants to talk about'), project: g(h, 'Their project'), link: g(h, 'Project link'),
    timing: g(h, 'Timing'), reach: g(h, 'Reach them by'), talkedTo: g(h, 'Talked to at the booth'), owner: g(h, 'Follow-up owner'), status: g(h, 'Status') };
  const tg = g(h, 'Telegram').toLowerCase().replace(/^@/, '');
  let p = byTicket.get(g(h, 'Check-in ticket')) || byEmail.get(M.normEmail(g(h, 'Email'))) || (tg && byTg.get(tg));
  if (p) { linked++; p.connect.push(entry); p.wantsCall = true; return; }
  connectOnly++;
  const email = g(h, 'Email');
  p = {
    id: 'HOT-' + (rid.replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toUpperCase() || String(connectOnly)), tickets: [], rows: [],
    name: g(h, 'Name'), company: g(h, 'Company'), role: g(h, 'Role'), teamSize: '', seniority: '',
    names: L.uniq([g(h, 'Name')]), companies: L.uniq([g(h, 'Company')]), roles: L.uniq([g(h, 'Role')]),
    student: false, studentHint: false, gradYear: '',
    emailDomains: L.uniq([(email.toLowerCase().split('@')[1] || '')].filter(d => !freeDomain(d))), website: g(h, 'Project link'),
    workDomain: M.workDomain(email, g(h, 'Project link')), linkedin: L.uniq([g(h, 'LinkedIn')]), x: [],
    focus: '', interests: [], workingOn: L.uniq([g(h, 'Their project')]), wantsCall: true, newsletter: false, checkedIn: g(h, 'Sent at'), tier: '',
    claims: { claimed: 0, alreadyClaimed: 0, checkAtBooth: 0 }, allAlreadyClaimed: false, connect: [entry],
    contact: { email, emails: email ? [email.toLowerCase()] : [], telegram: g(h, 'Telegram'), linkedin: g(h, 'LinkedIn'), x: '' },
  };
  people.push(p);
});

// ---------- automatic fit (today's matching.js) and farming signals ----------
people.forEach(p => {
  const r0 = rows.find(r => g(r, 'Ticket') === p.id) || {};
  const m = M.matchLead({ company: p.company, position: p.role, seniority: p.seniority, teamSize: p.teamSize, student: p.student,
    email: p.contact.email, url: p.website, interests: g(r0, 'Interests') || p.interests.join(', '), focus: p.focus,
    building: [p.workingOn.join(' '), p.connect.map(c => c.project + ' ' + c.topics).join(' ')].join(' ').trim(), wantsCall: p.wantsCall });
  p.auto = { pipeline: m.pipeline, priority: m.priority, level: m.level, fitScore: m.fitScore, owner: m.owner, product: m.product, workDomain: m.workDomain };
  p.farmSignals = [];
  if (p.claims.claimed > 1) p.farmSignals.push('claimed merch ' + p.claims.claimed + ' times');
  if (p.contact.emails.length > 1) p.farmSignals.push(p.contact.emails.length + ' different emails');
  if (p.names.length > 1) p.farmSignals.push(p.names.length + ' name variants');
  if (p.claims.alreadyClaimed) p.farmSignals.push(p.claims.alreadyClaimed + ' blocked repeat check-ins');
});

// ---------- write ----------
const events = L.count(rows, r => g(r, 'Event') || '');
const event = Object.keys(events).filter(Boolean).sort((a, b) => events[b] - events[a])[0] || C.event;
const out = L.outDir(A.out, event);
const research = L.RESEARCH_COLS.map(h => H.indexOf(h));
const owner = new Map();
people.forEach(p => p.tickets.forEach(t => owner.set(t, p.id)));
const doc = {
  event, layout, source: path.basename(A.leads), built: new Date().toISOString(), headerRow: leads.headerRow,
  researchColumns: research.every(i => i >= 0) ? { first: L.letters(research[0] + 1), last: L.letters(research[research.length - 1] + 1), contiguous: research.every((c, i) => !i || c === research[i - 1] + 1) } : null,
  rows: rows.map(r => ({ row: r._row, ticket: g(r, 'Ticket'), person: r._skip ? null : owner.get(g(r, 'Ticket')) || null, skip: r._skip,
    research: L.RESEARCH_COLS.map(h => g(r, h)) })),
  people,
};
const multi = people.filter(p => p.tickets.length > 1);
const summary = {
  event, layout, rows: rows.length, skipped: L.count(rows.filter(r => r._skip), r => r._skip), people: people.length,
  multiRowPeople: multi.length, extraRows: multi.reduce((n, p) => n + p.tickets.length - 1, 0),
  connectRequests: hotRows.length, connectLinked: linked, connectOnly, students: people.filter(p => p.student).length,
  studentHints: people.filter(p => !p.student && p.studentHint).length, workDomain: people.filter(p => p.workDomain).length,
  wantsCall: people.filter(p => p.wantsCall).length, farmSignals: people.filter(p => p.farmSignals.length).length,
};
L.writeJson(path.join(out, 'people.json'), doc);
L.writeJson(path.join(out, 'summary.json'), summary);
console.log(JSON.stringify(summary, null, 1));
console.log('wrote people.json and summary.json in ' + out);
