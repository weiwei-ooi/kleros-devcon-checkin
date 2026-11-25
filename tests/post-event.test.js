// scripts/post-event/ on synthetic exports in tests/fixtures/ (fictional "(example)" people only): merging
// check-ins into people, the research queue and brief, the ranking, the Leads research block, the Agent log rows
// and the BD workbook (when python3 has openpyxl). Outputs go to a temp folder outside the repo.
//   node tests/post-event.test.js
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const PE = path.join(ROOT, 'scripts', 'post-event');
const FX = path.join(__dirname, 'fixtures');
const L = require('../scripts/post-event/lib.js');

let pass = 0, fail = 0;
function check(name, cond, info) {
  if (cond) pass++; else fail++;
  if (!cond || process.env.VERBOSE) console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  ' + JSON.stringify(info === undefined ? '' : info).slice(0, 500)));
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kleros-post-event-'));
const node = (script, args) => cp.spawnSync(process.execPath, [path.join(PE, script)].concat(args), { encoding: 'utf8' });
const read = (dir, f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[a-z]{2,}/;

try {
  /* ------------------------------------------------------------- people */
  const A = path.join(tmp, 'refresh');
  let r = node('people.js', ['--leads', path.join(FX, 'leads-refresh.csv'), '--hot', path.join(FX, 'hot-leads.csv'), '--team-domain', 'example.net', '--out', A]);
  check('people.js runs', r.status === 0, r.stderr);
  const doc = read(A, 'people.json'), sum = read(A, 'summary.json');
  const P = id => doc.people.find(p => p.id === id) || {};
  check('layout and event from the export', doc.layout === 'refresh' && doc.event === 'Devcon Test Exampleville', [doc.layout, doc.event]);
  check('test and team rows skipped', sum.skipped.test === 1 && sum.skipped.team === 1, sum.skipped);
  check('9 people from 13 check-ins and 1 Connect-only request', doc.people.length === 9, doc.people.map(p => p.id));
  check('same email (+tag) merged', JSON.stringify(P('K-ADAAAA').tickets) === '["K-ADAAAA","K-ADABBB"]', P('K-ADAAAA').tickets);
  check('same X handle merged', JSON.stringify(P('K-CYAAAA').tickets) === '["K-CYAAAA","K-CYBBBB"]', P('K-CYAAAA').tickets);
  check('same Telegram ID merged', JSON.stringify(P('K-DEEAAA').tickets) === '["K-DEEAAA","K-DEEBBB"]', P('K-DEEAAA').tickets);
  check('same name + company merged', JSON.stringify(P('K-FAYAAA').tickets) === '["K-FAYAAA","K-FAYBBB"]', P('K-FAYAAA').tickets);
  check('primary is the Claimed row', P('K-DEEAAA').name === 'Dee Example' && P('K-ADAAAA').contact.email === 'ada@agentra.example.com', P('K-DEEAAA').name);
  check('farming signals', P('K-CYAAAA').farmSignals.length >= 2, P('K-CYAAAA').farmSignals);
  check('student from the Student column', P('K-BOAAAA').student === true, P('K-BOAAAA').student);
  check('Connect linked by ticket, retry deduped', P('K-ADAAAA').connect.length === 1 && P('K-ADAAAA').wantsCall === true, P('K-ADAAAA').connect);
  check('Connect linked by email', P('K-EVEAAA').connect.length === 1, P('K-EVEAAA').connect);
  check('Connect-only person, test request ignored', P('HOT-REQIVY').connect && P('HOT-REQIVY').tickets.length === 0 && !doc.people.some(p => /^Test:/.test(p.name)),
    doc.people.map(p => p.id));
  check('every Leads row accounted for', doc.rows.length === 14 && doc.rows.filter(x => x.skip).length === 2, doc.rows.length);
  check('research columns located', doc.researchColumns && doc.researchColumns.first === 'AD' && doc.researchColumns.contiguous, doc.researchColumns);
  check('summary has counts only', !EMAIL.test(JSON.stringify(sum)), sum);
  check('nothing printed but counts', !EMAIL.test(r.stdout), r.stdout.slice(0, 300));

  const early = path.join(tmp, 'early');
  r = node('people.js', ['--leads', path.join(FX, 'leads-refresh.csv'), '--team-domain', 'example.net', '--before', '2031-03-13', '--out', early]);
  check('--before drops check-ins from before the event', r.status === 0 && read(early, 'summary.json').skipped.before === 12 && read(early, 'people.json').people.length === 0 &&
    read(early, 'people.json').event === 'Devcon Test Exampleville',
    r.status === 0 ? read(early, 'summary.json').skipped : r.stderr);

  /* -------------------------------------------------------------- brief */
  r = node('brief.js', ['--people', path.join(A, 'people.json'), '--batch', '3']);
  check('brief.js runs', r.status === 0, r.stderr);
  const queue = read(A, 'research-queue.json');
  check('students and already-claimed left out', !queue.some(q => q.id === 'K-BOAAAA') && queue.length === 8, queue.map(q => q.id));
  const hot = q => q.auto.priority === 'Hot' || q.wantsCall || q.connect.length > 0;
  const order = queue.map(q => [hot(q) ? 0 : 1, q.workDomain ? 0 : 1, -q.auto.fitScore]);
  const le = (a, b) => a[0] < b[0] || (a[0] === b[0] && (a[1] < b[1] || (a[1] === b[1] && a[2] <= b[2])));
  check('ordered Hot, work domain, fit score', order.every((o, i) => !i || le(order[i - 1], o)), order);
  check('no email address or Telegram username in the queue', !EMAIL.test(JSON.stringify(queue)) && JSON.stringify(queue).indexOf('tst_cy_tg') < 0, 0);
  check('batches of 3', fs.readdirSync(path.join(A, 'batches')).length === 3, fs.readdirSync(path.join(A, 'batches')));
  const brief = fs.readFileSync(path.join(A, 'research-brief.md'), 'utf8');
  check('brief filled in', brief.indexOf('{{') < 0 && brief.indexOf('Devcon Test Exampleville') >= 0, (brief.match(/\{\{\w+\}\}/) || [])[0]);
  check('brief: escrow deprecated', /Escrow is being deprecated/.test(brief), 0);
  check('brief: focus pipelines from matching.js', L.loadSite().M.KLEROS_USE_CASES.filter(u => u.focus).every(u => brief.indexOf(u.short) >= 0), 0);
  check('brief: public professional information only', /Public professional information only/.test(brief), 0);
  const C = L.loadSite().C, tpl = fs.readFileSync(path.join(PE, 'brief-template.md'), 'utf8');
  check('brief: no edition literal in the template', [C.edition, C.city].every(w => tpl.indexOf(w) < 0), 0);

  /* --------------------------------------------------------------- rank */
  r = node('rank.js', ['--people', path.join(A, 'people.json'), '--research', path.join(FX, 'research.json'), '--relationships', path.join(FX, 'relationships.csv'),
    '--stamp', '1 Apr 2031', '--by', 'Test agent', '--delete-by', '1 Apr 2032']);
  check('rank.js runs', r.status === 0, r.stderr);
  const ranked = read(A, 'ranked.json');
  const rows = ranked.rows, R = n => rows.find(x => x.Name === n) || {};
  check('order: calibrated Reach out first, then Already in touch, Worth a look', rows.slice(0, 4).map(x => x.Name).join() === 'Dee Example,Ada Example,Eve Example,Ivy Example',
    rows.map(x => x.Name + ':' + x.Verdict));
  check('calibration upgrades and rewrites', R('Dee Example').Verdict === 'Reach out' && R('Dee Example').Why === 'Owns chargebacks at a card company (example).', R('Dee Example'));
  check('second review downgrades and corrects', R('Ivy Example').Verdict === 'Worth a look' && R('Ivy Example')['Verified title'] === 'Student founder (example)' && R('Ivy Example').Confidence === 'Low',
    R('Ivy Example'));
  check('relationship by company: Already in touch, contact', R('Eve Example').Verdict === 'Already in touch' && R('Eve Example')['Kleros contact'] === 'Sam' && R('Eve Example').Bucket === 'A',
    R('Eve Example'));
  check('relationship by domain: note and contact', R('Gus Example')['Kleros contact'] === 'Alex' && /Known competitor/.test(R('Gus Example')['Existing Kleros relationship']), R('Gus Example'));
  check('competitor flag kept', R('Gus Example')['Flag type'] === 'Competitor', R('Gus Example')['Flag type']);
  check('farming and junk score 0', R('Fay Example').Score === 0 && R('Fay Example').Verdict === 'No' && rows[rows.length - 1].Name === 'Fay Example', R('Fay Example'));
  check('students not researched: Nurture, Student', R('Bo Example').Verdict === 'Nurture' && R('Bo Example').Student === 'Yes', R('Bo Example'));
  check('missing research: Not researched', R('Hal Example').Verdict === 'Not researched' && R('Hal Example').Bucket === 'C', R('Hal Example'));
  check('buckets', JSON.stringify(ranked.meta.counts.buckets) === JSON.stringify({ A: 3, B: 1, C: 5 }), ranked.meta.counts.buckets);
  check('meta: event and deletion date', ranked.meta.event === 'Devcon Test Exampleville' && ranked.meta.deleteBy === '1 Apr 2032', ranked.meta);
  check('Connect-only ticket label', R('Ivy Example').Ticket === '(Connect form only)', R('Ivy Example').Ticket);
  check('ranks 1..n', rows.every((x, i) => x.Rank === i + 1), 0);

  const block = L.parseCsv(fs.readFileSync(path.join(A, 'leads-research-columns.csv'), 'utf8'));
  check('one line per Leads row, 13 columns', block.length === 15 && block.every(b => b.length === 13), [block.length, block.map(b => b.length)]);
  check('test row skipped with a note', block[0][0] === 'Skip' && /Test or example/.test(block[0][9]), block[0]);
  check('duplicate row points at the person', block[3][0] === 'Skip' && /same person as K-ADAAAA/.test(block[3][9]), block[3]);
  check('researched row', block[2][0] === 'Done' && block[2][1] === '1 Apr 2031' && block[2][2] === 'Test agent' && block[2][10] === 'Integration', block[2]);
  check('formula-looking research text escaped', block[7][4] === "'=Head of Disputes (example)", block[7][4]);
  check('student row skipped', block[4][0] === 'Skip' && /Student/.test(block[4][9]), block[4]);
  check('blank row stays blank', block[13].every(v => v === ''), block[13]);
  check('row without new research keeps the Sheet values', block[14][0] === 'Done' && block[14][5] === 'Kept from the Sheet (example).', block[14]);
  check('paste range printed', /Leads!AD3:AP17/.test(r.stdout), r.stdout.slice(-300));
  const log = L.parseCsv(fs.readFileSync(path.join(A, 'agent-log.csv'), 'utf8'));
  check('Agent log: one row per written Leads row', log.length === 13 && log.every(x => x.length === 6 && x[3] === 'enrich'), log.length);

  /* ------------------------------------------------- pre-refresh export */
  const B = path.join(tmp, 'pre');
  r = node('people.js', ['--leads', path.join(FX, 'leads-pre-refresh.csv'), '--out', B]);
  const old = r.status === 0 ? read(B, 'people.json') : { people: [] };
  check('pre-refresh export: header row found under a title line', r.status === 0 && old.layout === 'pre-refresh' && old.headerRow === 3, r.stderr || old.headerRow);
  check('pre-refresh: test ticket skipped, email duplicates merged', old.people.length === 3 && (old.people.find(p => p.id === 'K-JOAAAA') || {}).tickets.length === 2, old.people.map(p => p.id));
  check('pre-refresh: research columns AA:AM', old.researchColumns && old.researchColumns.first === 'AA' && old.researchColumns.last === 'AM', old.researchColumns);
  r = node('brief.js', ['--people', path.join(B, 'people.json')]);
  const q2 = r.status === 0 ? read(B, 'research-queue.json') : [];
  check('pre-refresh: student and college hints left out', q2.length === 1 && q2[0].id === 'K-JOAAAA', q2.map(q => q.id));
  r = node('brief.js', ['--people', path.join(B, 'people.json'), '--include-students']);
  check('--include-students queues them last', r.status === 0 && read(B, 'research-queue.json').map(q => q.id)[0] === 'K-JOAAAA' && read(B, 'research-queue.json').length === 3, r.stderr);

  /* ----------------------------------------------------- output folder */
  r = node('people.js', ['--leads', path.join(FX, 'leads-pre-refresh.csv'), '--out', path.join(ROOT, 'tests', 'post-event-out')]);
  check('refuses to write inside the repo', r.status !== 0 && /Refusing/.test(r.stderr) && !fs.existsSync(path.join(ROOT, 'tests', 'post-event-out')), r.stderr);
  const def = L.resolveOut(undefined, 'Devcon Test Exampleville');
  check('default folder: .claude/private/post-event/<event>', def === path.join(ROOT, '.claude', 'private', 'post-event', 'devcon-test-exampleville'), def);
  check('a folder under .claude/private is allowed', L.resolveOut(path.join(ROOT, '.claude', 'private', 'x')) === path.join(ROOT, '.claude', 'private', 'x'), 0);

  /* ----------------------------------------------------------- workbook */
  const has = cp.spawnSync('python3', ['-c', 'import openpyxl'], { encoding: 'utf8' });
  if (has.status !== 0) console.log('skip workbook.py: python3 with openpyxl not found');
  else {
    const xlsx = path.join(A, 'bd.xlsx');
    r = cp.spawnSync('python3', [path.join(PE, 'workbook.py'), path.join(A, 'ranked.json'), xlsx], { encoding: 'utf8' });
    check('workbook.py runs', r.status === 0 && fs.existsSync(xlsx), r.stderr);
    const probe = `
import json, sys, openpyxl
wb = openpyxl.load_workbook(sys.argv[1])
out = {"sheets": wb.sheetnames, "rows": {n: wb[n].max_row for n in wb.sheetnames}}
ws = wb["Ranked leads"]
h = [c.value for c in ws[1]]
out["head"] = h
cells = [c for row in ws.iter_rows(min_row=2) for c in row]
out["formulas"] = [c.value for c in cells if c.data_type == "f"]
out["escaped"] = [c.value for c in cells if isinstance(c.value, str) and c.value[:1] == "=" and c.data_type == "s"]
cn = wb["Connect requests"]
out["connect"] = [c.data_type for row in cn.iter_rows(min_row=2) for c in row if isinstance(c.value, str) and c.value[:1] == "="]
out["readme"] = " ".join(str(c.value) for c in wb["Read me"]["A"] if c.value)
print(json.dumps(out))`;
    const pr = cp.spawnSync('python3', ['-c', probe, xlsx], { encoding: 'utf8' });
    let o = {};
    try { o = JSON.parse(pr.stdout); } catch (e) { check('workbook readable', false, pr.stderr); }
    check('tabs', JSON.stringify(o.sheets) === JSON.stringify(['Read me', 'Ranked leads', 'By owner', 'Connect requests', 'Community and students']), o.sheets);
    check('Ranked leads: the 4 A and B people', o.rows && o.rows['Ranked leads'] === 5, o.rows);
    check('Community and students: the other 5', o.rows && o.rows['Community and students'] === 6, o.rows);
    check('BD input columns', o.head && ['BD owner', 'Status', 'Notes'].every(h => o.head.indexOf(h) >= 0), o.head);
    check('no formulas, formula-looking text kept as text', o.formulas && !o.formulas.length && o.escaped.length >= 1 && o.connect.every(t => t === 's'), [o.formulas, o.escaped, o.connect]);
    check('Read me: deletion date', o.readme && o.readme.indexOf('1 Apr 2032') >= 0, 0);
    const tab = path.join(A, 'Ranked leads.xlsx');
    r = cp.spawnSync('python3', [path.join(PE, 'workbook.py'), path.join(A, 'ranked.json'), tab, '--sheet-tab'], { encoding: 'utf8' });
    const t = cp.spawnSync('python3', ['-c', 'import openpyxl,sys;wb=openpyxl.load_workbook(sys.argv[1]);print(wb.sheetnames, wb.active.max_row)', tab], { encoding: 'utf8' });
    check('--sheet-tab: one tab with everyone', r.status === 0 && /\['Ranked leads'\] 10/.test(t.stdout), [r.stderr, t.stdout]);
    r = cp.spawnSync('python3', [path.join(PE, 'workbook.py'), path.join(A, 'ranked.json'), path.join(ROOT, 'tests', 'bd.xlsx')], { encoding: 'utf8' });
    check('workbook.py refuses the repo too', r.status !== 0 && !fs.existsSync(path.join(ROOT, 'tests', 'bd.xlsx')), r.stderr);
  }
} catch (e) {
  check('post-event pipeline', false, String(e && e.stack || e));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.rmSync(path.join(PE, '__pycache__'), { recursive: true, force: true });
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
