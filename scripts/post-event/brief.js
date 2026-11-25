#!/usr/bin/env node
// Step 2: the research queue. Takes people.json, leaves out students, Kleros-team and test rows and people whose
// every check-in was already claimed, orders the rest (Hot first, then a work domain, then fit score) and writes
// research-queue.json, batches/batch-NN.json and research-brief.md, the prompt for the research agents. No email
// addresses or Telegram usernames go into the queue: only company domains and professional profiles.
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./lib');

const USAGE = `node scripts/post-event/brief.js --people DIR/people.json [--out DIR] [--batch 15] [--include-students]
  --out               default: the folder people.json is in
  --include-students  queue students too, after everyone else (a light check)`;
const A = L.args(process.argv.slice(2), USAGE);
if (!A.people) L.die(USAGE);
const { M } = L.loadSite();
const doc = L.readJson(A.people);
const out = L.outDir(A.out || path.dirname(path.resolve(A.people)), doc.event);
const size = Math.max(1, Number(A.batch) || 15);

const hot = p => p.auto.priority === 'Hot' || p.wantsCall || p.connect.length > 0;
const student = L.studentOf(doc.layout);
const queue = doc.people
  .filter(p => !p.allAlreadyClaimed && (A['include-students'] || !student(p)))
  .sort((a, b) => (student(a) - student(b)) || (hot(b) - hot(a)) || (!!b.workDomain - !!a.workDomain) ||
    (b.auto.fitScore - a.auto.fitScore) || a.name.localeCompare(b.name))
  .map(p => ({
    id: p.id, names: p.names, companies: p.companies, roles: p.roles, teamSize: p.teamSize, seniority: p.seniority, student: student(p),
    emailDomains: p.emailDomains, website: p.website, workDomain: p.workDomain, linkedin: p.linkedin, x: p.x, focus: p.focus,
    interests: p.interests, workingOn: p.workingOn, wantsCall: p.wantsCall,
    connect: p.connect.map(c => ({ topics: c.topics, project: c.project, link: c.link, timing: c.timing, talkedTo: c.talkedTo })),
    tier: p.tier, farmSignals: p.farmSignals, auto: { pipeline: p.auto.pipeline, priority: p.auto.priority, fitScore: p.auto.fitScore },
  }));

L.writeJson(path.join(out, 'research-queue.json'), queue);
const dir = path.join(out, 'batches');
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const batches = [];
for (let i = 0; i < queue.length; i += size) {
  const f = 'batch-' + String(batches.length + 1).padStart(2, '0') + '.json';
  L.writeJson(path.join(dir, f), queue.slice(i, i + size));
  batches.push(f);
}

const focus = M.KLEROS_USE_CASES.filter(u => u.focus);
const fill = {
  event: doc.event,
  focus: focus.map(u => '- ' + u.short + ': ' + u.product + '. ' + (u.pitch || u.tagline || '')).join('\n'),
  others: M.KLEROS_USE_CASES.filter(u => !u.focus).map(u => u.short).join(', '),
  pipelines: M.KLEROS_USE_CASES.map(u => '"' + u.short + '"').concat(['"Other"']).join(', '),
  count: String(queue.length), batches: String(batches.length),
};
const brief = fs.readFileSync(path.join(__dirname, 'brief-template.md'), 'utf8').replace(/\{\{(\w+)\}\}/g, (m, k) => (k in fill ? fill[k] : m));
fs.writeFileSync(path.join(out, 'research-brief.md'), brief);

const summary = { queued: queue.length, hot: queue.filter(q => q.auto.priority === 'Hot' || q.wantsCall || q.connect.length).length,
  workDomain: queue.filter(q => q.workDomain).length, batches: batches.length,
  leftOut: { students: A['include-students'] ? 0 : doc.people.filter(student).length, alreadyClaimed: doc.people.filter(p => p.allAlreadyClaimed).length } };
console.log(JSON.stringify(summary, null, 1));
console.log('wrote research-queue.json, research-brief.md and ' + batches.length + ' batch file(s) in ' + out);
