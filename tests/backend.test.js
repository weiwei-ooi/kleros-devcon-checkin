// Backend scenarios: site/config.js + site/matching.js + apps-script/Code.gs (the bundle) in a fake Apps Script
// world (gas-env.js). Covers the API in the apps-script/Code.gs header.
//   node tests/backend.test.js
'use strict';
const vm = require('vm');
const E = require('./gas-env');
const M = require('../site/matching.js');

const C0 = (() => { const c = {}; vm.createContext(c); vm.runInContext(E.read('site/config.js'), c); return c.KLEROS_BOOTH_CONFIG; })();
const TOKEN = '123456789:' + 'TESTONLY'.repeat(4);   // fake, matches the bot token shape only
const TICKET = /^K-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
const PERMANENT = ['bad request', 'invalid check-in', 'invalid email', 'kiosk unauthorised', 'invalid request'];
const FOCUS = ((M.KLEROS_USE_CASES || []).filter(u => u.focus && u.card)[0] || { card: { label: 'Disputes for AI Agents' } }).card.label;
const TEAM = (M.TEAM_SIZES || ['Just Me', '2–10', '11+']);

let pass = 0, fail = 0;
function check(name, cond, info) {
  if (cond) pass++; else fail++;
  if (!cond) console.log('FAIL ' + name + '  ' + JSON.stringify(info === undefined ? '' : info, (k, v) => (v instanceof Date ? v.toISOString() : v)).slice(0, 600));
  else if (process.env.VERBOSE) console.log('ok   ' + name);
}
function scenario(name, fn) {
  const before = fail;
  try { fn(); } catch (e) { fail++; console.log('FAIL ' + name + ' threw: ' + (e && e.stack || e).toString().split('\n').slice(0, 4).join(' | ')); }
  console.log((fail === before ? 'ok   ' : 'FAIL ') + name);
}

// A project after setup(): fresh Sheet, keys made, event open.
function world(override, opts) {
  const app = E.load(E.bundle(override), E.newState(opts));
  app.run('setup');
  return app;
}
const ladder = tiers => 'KLEROS_BOOTH_CONFIG.merch.tiers = ' + JSON.stringify(tiers) + ';';

let seq = 0;
function person(o) {
  seq++;
  return Object.assign({
    id: 'client-' + String(seq).padStart(4, '0') + '-test', ts: new Date().toISOString(), event: 'Some other event', ticket: '',
    student: false, name: 'Test: Visitor ' + seq, company: 'Acme ' + seq + ' Labs', university: '', gradYear: '',
    position: 'Engineer / Developer', teamSize: TEAM[1], url: '', email: 'visitor' + seq + '@example.org',
    linkedin: '', x: '', focus: FOCUS, interests: [FOCUS], building: '', newsletter: false, kiosk: '',
  }, o || {});
}
const rowOf = (app, id) => app.rows().find(r => r['Client ID'] === id);
const cell = (app, id, h) => (rowOf(app, id) || {})[h];
const verify = (app, id, extra) => app.post(Object.assign({ action: 'verify', id }, extra || {}));
let upd = 1;
const tgMsg = (app, from, text, chat) => app.state.tg.updates.push({ update_id: upd++, message: { from: { id: from, username: 'user' + from, first_name: 'U' }, chat: { id: chat ? -100 : from, type: chat || 'private' }, text } });
const tgTap = (app, from) => app.state.tg.updates.push({ update_id: upd++, callback_query: { id: 'cb' + upd, from: { id: from, username: 'user' + from }, data: 'check' } });
const lastSent = app => app.state.tg.sent[app.state.tg.sent.length - 1] || {};
let rid = 0;
function connectBody(o) {
  rid++;
  return Object.assign({ action: 'connect', rid: 'req-' + rid + '-test', event: 'whatever', name: 'Pat Example', company: 'Agentra (example)', position: 'Founder / Co-founder',
    email: 'pat' + rid + '@example.org', telegram: '@tst_pat_example', linkedin: '', topics: ['Using Kleros in my product'], project: 'An agent marketplace',
    link: 'agentra.example.org', timing: 'Ready now', reach: 'Telegram', met: 'Sam', checkin: '', ticket: '' }, o || {});
}

const SPEC_HEADERS = [
  'Ticket', 'Checked in at', 'Name', 'Company', 'Student', 'Graduation year', 'Role', 'Team size', 'Email', 'Website', 'Telegram', 'LinkedIn', 'X',
  'Main focus', 'Interests', 'Working on', 'Wants call', 'Newsletter',
  'Pipeline', 'Primary use case', 'Secondary use case', 'Level', 'Fit score', 'Priority', 'Suggested product', 'Owner', 'Next step', 'Match reasons', 'Work domain',
  'Research status', 'Researched at', 'Researched by', 'Confidence', 'Verified title', 'Company summary', 'Company stage', 'Funding & backers', 'Ecosystems',
  'Relevance to Kleros', 'Flag type', 'Flags', 'Sources',
  'Status', 'Assigned to', 'Last contact', 'Team notes', 'Merch given', 'Returning visitor',
  'Tier', 'Claim', 'Claim reason', 'Duplicate of', 'Telegram check', 'Telegram account', 'Telegram ID', 'Followed X', 'Followed LinkedIn', 'Kleros 101',
  'Quiz wrong picks', 'Steps updated',
  'Priority rank', 'Level rank', 'Source', 'Event', 'Client ID', 'Client time', 'Identity keys', 'Matching version'];
const SPEC_HOT = ['Sent at', 'Name', 'Company', 'Role', 'Email', 'Telegram', 'LinkedIn', 'Wants to talk about', 'Their project', 'Project link',
  'Timing', 'Reach them by', 'Talked to at the booth', 'Check-in ticket', 'Pipeline', 'Follow-up owner', 'Status', 'Team notes', 'Event', 'Request ID'];
// Last edition's Leads layout (60 columns, before the refresh), for the read-only checks.
const OLD_GROUPS = [
  ['Who they are', ['Ticket', 'Checked in at', 'Name', 'Company', 'Role', 'Seniority', 'Email', 'Telegram', 'LinkedIn', 'X']],
  ['What they told us', ['Interests', 'Other interest', 'Kleros use case idea', 'Working on', 'Wants call', 'Newsletter']],
  ['Kleros fit (automatic)', ['Pipeline', 'Primary use case', 'Secondary use case', 'Level', 'Fit score', 'Priority', 'Suggested product', 'Owner', 'Next step', 'Match reasons']],
  ['Background research (agents)', ['Research status', 'Researched at', 'Researched by', 'Confidence', 'Verified title', 'Company summary', 'Company stage',
    'Funding & backers', 'Ecosystems', 'Relevance to Kleros', 'Flag type', 'Flags', 'Sources']],
  ['Team follow-up', ['Status', 'Assigned to', 'Last contact', 'Team notes', 'Merch given', 'Returning visitor']],
  ['System', ['Priority rank', 'Level rank', 'Source', 'Event', 'Client ID']],
  ['Merch tier', ['Tier', 'Claim', 'Telegram check', 'Telegram account', 'Telegram ID', 'Followed X', 'Followed LinkedIn', 'Kleros 101', 'Quiz wrong picks', 'Steps updated']]];

/* ------------------------------------------------------------------ setup */

scenario('setup: fresh project builds the Sheet, opens the event, keeps secrets out of the log', () => {
  const app = world();
  const st = app.state, ss = app.ss();
  check('SHEET_ID set', ss && st.props.SHEET_ID === ss.id, st.props.SHEET_ID);
  check('Sheet named from the edition', ss && ss.name === 'Kleros ' + C0.edition + ' · Booth Leads Database', ss && ss.name);
  check('default empty tab of the new Sheet removed', ss && !ss.sheets.some(s => s.name === 'Sheet1'), ss && ss.sheets.map(s => s.name));
  check('Leads, Hot leads and Agent log exist', ['Leads', 'Hot leads', 'Agent log'].every(n => app.tab(n)), ss && ss.sheets.map(s => s.name));
  check('Leads headers are the spec layout, in order', JSON.stringify(app.headers().filter(Boolean)) === JSON.stringify(SPEC_HEADERS), app.headers().filter(Boolean));
  check('Hot leads headers, Request ID last', JSON.stringify(app.headers('Hot leads').filter(Boolean)) === JSON.stringify(SPEC_HOT), app.headers('Hot leads').filter(Boolean));
  check('SHEET_EVENT and EVENT_STATUS', st.props.SHEET_EVENT === C0.event && st.props.EVENT_STATUS === 'open', [st.props.SHEET_EVENT, st.props.EVENT_STATUS]);
  check('three keys created, no ADMIN_KEY', ['DASHBOARD_KEY', 'AGENT_KEY', 'KIOSK_KEY'].every(k => String(st.props[k] || '').length >= 32) && !st.props.ADMIN_KEY,
    Object.keys(st.props));
  check('keys all different', new Set([st.props.DASHBOARD_KEY, st.props.AGENT_KEY, st.props.KIOSK_KEY]).size === 3, 0);
  const secrets = [st.props.DASHBOARD_KEY, st.props.AGENT_KEY, st.props.KIOSK_KEY];
  check('no key in any log line', !st.logs.some(l => secrets.some(s => l.indexOf(s) >= 0)), st.logs);
  const opens = st.triggers.filter(t => t.handler === 'onOpen');
  check('one onOpen trigger, for this Sheet', opens.length === 1 && opens[0].sourceId === ss.id, st.triggers);
  check('time zone from config', ss.tz === C0.timeZone, ss.tz);
  const leads = app.tab('Leads');
  check('tier conditional formats from the ladder', C0.merch.tiers.every(t => leads.cf.some(r => r.text === t.name && String(r.background).toLowerCase() === t.color.toLowerCase())),
    leads.cf.map(r => [r.text, r.background]));
  check('Claim formats: Already claimed and Check at booth', ['Already claimed', 'Check at booth'].every(x => leads.cf.some(r => r.text === x)), leads.cf.map(r => r.text));

  app.run('setup');
  check('second setup: still one onOpen trigger', st.triggers.filter(t => t.handler === 'onOpen').length === 1, st.triggers);
  check('second setup: keys kept', secrets.every((s, i) => s === [st.props.DASHBOARD_KEY, st.props.AGENT_KEY, st.props.KIOSK_KEY][i]), 0);
});

scenario('setup: never deletes a tab it does not know; refuses a foreign Leads layout', () => {
  const app = world();
  const ss = app.ss();
  const extra = E.newSheetModel('Ranked leads');
  ss.sheets.push(extra);
  E.store(extra, 1, 1, 'Rank'); E.store(extra, 2, 1, 1);
  app.post(person());
  app.run('setup');
  check('unknown tab kept with its data', app.tab('Ranked leads') && E.valueAt(app.tab('Ranked leads'), 2, 1) === 1, ss.sheets.map(s => s.name));
  check('Leads rows kept', app.rows().length === 1, app.rows().length);

  // A Sheet that ss_() did not create in this run keeps its empty default tab too.
  const st = E.newState();
  const other = E.newSpreadsheet(st, 'Existing');
  st.props.SHEET_ID = other.id;
  const app2 = E.load(E.bundle(), st);
  app2.run('setup');
  check('existing Sheet: its Sheet1 is kept', other.sheets.some(s => s.name === 'Sheet1'), other.sheets.map(s => s.name));

  // Last edition's layout with data: setup must refuse and change nothing.
  const old = oldWorld();
  const before = JSON.stringify(old.tab('Leads').cells);
  const tabs = old.ss().sheets.map(s => s.name).join();
  old.run('setup');
  check('foreign layout: Leads untouched', JSON.stringify(old.tab('Leads').cells) === before, 0);
  check('foreign layout: no tab removed', tabs.split(',').every(n => old.tab(n)), old.ss().sheets.map(s => s.name));
  check('foreign layout: says to run newEdition()', old.state.logs.some(l => /newEdition/.test(l)), old.state.logs);
});

/* ------------------------------------------------------------- check-in */

scenario('check-in: server owns ticket, time, source and event', () => {
  const app = world();
  const a = person({ ticket: 'K-ABCDEF', ts: '2001-02-03T04:05:06.000Z', event: 'Hackers Conf', source: 'kiosk', wantsCall: true });
  let r = app.post(a);
  check('answer shape', r.ok === true && r.ticket === 'K-ABCDEF' && typeof r.tierIndex === 'number' && 'tier' in r && 'claimed' in r, r);
  check('first tier', r.tier === C0.merch.tiers[0].name && r.tierIndex === 1 && !r.claimed, r);
  const row = rowOf(app, a.id);
  const at = row['Checked in at'];
  check('Checked in at is server time', at instanceof Date && Math.abs(at.getTime() - Date.now()) < 120000, at);
  check('Client time from d.ts', row['Client time'] && new Date(row['Client time']).getTime() === Date.parse(a.ts), row['Client time']);
  check('Source qr without a kiosk token', row['Source'] === 'qr', row['Source']);
  check('Event from config', row['Event'] === C0.event, row['Event']);
  check('Wants call ignores the payload', row['Wants call'] === 'No', row['Wants call']);
  check('Research status Pending, Claim Claimed, Merch given false', row['Research status'] === 'Pending' && row['Claim'] === 'Claimed' && row['Merch given'] === false,
    [row['Research status'], row['Claim'], row['Merch given']]);
  check('Matching version written', row['Matching version'] === M.MATCHING_VERSION, row['Matching version']);

  r = app.post(person({ ticket: 'K-ABCDEF' }));
  check('ticket already used: a fresh one', r.ok && TICKET.test(r.ticket) && r.ticket !== 'K-ABCDEF', r);
  ['K-ABC', 'K-ABCDE0', 'DV-TEST-1', 'k-abcdef', ''].forEach(t => {
    const x = app.post(person({ ticket: t }));
    check('bad ticket ' + JSON.stringify(t) + ' replaced', x.ok && TICKET.test(x.ticket), x);
  });
  const b = person({ ts: 'not a date' });
  app.post(b);
  check('invalid d.ts: empty Client time', cell(app, b.id, 'Client time') === '', cell(app, b.id, 'Client time'));
  const tickets = app.rows().map(x => x['Ticket']);
  check('tickets unique', new Set(tickets).size === tickets.length, tickets);

  r = app.post(a);
  check('same client id again: duplicate with stored ticket', r.ok && r.duplicate === true && r.ticket === 'K-ABCDEF' && 'tier' in r, r);
  check('no second row', app.rows().filter(x => x['Client ID'] === a.id).length === 1, 0);
});

scenario('check-in: validation and permanent errors', () => {
  const app = world();
  const n0 = app.rows().length;
  const cases = [
    ['not JSON', 'nope', 'bad request'],
    ['id too short', person({ id: 'short' }), 'invalid check-in'],
    ['id with spaces', person({ id: 'has spaces in it' }), 'invalid check-in'],
    ['no name', person({ name: '' }), 'invalid check-in'],
    ['placeholder company', person({ company: 'Independent' }), 'invalid check-in'],
    ['two-letter company', person({ company: 'ab' }), 'invalid check-in'],
    ['unknown role', person({ position: 'Wizard' }), 'invalid check-in'],
    ['student without graduation year', person({ student: true, university: 'Example University', gradYear: '', company: '', position: 'Student' }), 'invalid check-in'],
    ['bad email format', person({ email: 'not-an-email' }), 'invalid email'],
    ['email typo TLD', person({ email: 'ana@gmail.con' }), 'invalid email'],
    ['reserved domain', person({ email: 'ana@company.test' }), 'invalid email'],
  ];
  cases.forEach(([name, body, err]) => {
    const r = app.post(body);
    check(name + ' -> ' + err, r.ok === false && r.error === err, r);
  });
  check('nothing written', app.rows().length === n0, app.rows().length);
  check('every error above is permanent', cases.every(c => PERMANENT.indexOf(c[2]) >= 0), 0);
});

scenario('check-in: fields, student path, handles, work domain', () => {
  const app = world();
  const a = person({ url: 'https://www.acme-example.org/about', linkedin: 'https://www.linkedin.com/in/tst-ana-example-0001/?trk=x', x: 'https://x.com/Tst_Ana_Example/status/1',
    email: ' Test.Visitor.Ana@Example.ORG ', building: 'An agent marketplace where agents hire other agents for tasks, with payments.' });
  app.post(a);
  const row = rowOf(app, a.id) || {};
  check('Website stored', row['Website'] === a.url, row['Website']);
  check('LinkedIn stored as profile URL', row['LinkedIn'] === M.linkedinUrl('tst-ana-example-0001'), row['LinkedIn']);
  check('X stored as @handle', row['X'] === '@Tst_Ana_Example', row['X']);
  check('Main focus and Interests', row['Main focus'] === FOCUS && String(row['Interests']).indexOf(FOCUS) >= 0, [row['Main focus'], row['Interests']]);
  check('Work domain', row['Work domain'] === M.workDomain('test.visitor.ana@example.org', a.url), row['Work domain']);
  const keys = String(row['Identity keys'] || '').split(/\s+/);
  check('Identity keys hold e:, x:, l:, n:', ['e:' + M.normEmail(a.email), 'x:tst_ana_example', 'l:tst-ana-example-0001', 'n:' + M.nameKey(a.name, a.company)].every(k => keys.indexOf(k) >= 0), keys);
  check('Team size stored', row['Team size'] === TEAM[1], row['Team size']);
  const fit = M.matchLead({ company: a.company, position: a.position, teamSize: a.teamSize, student: false, email: a.email, url: a.url, interests: a.interests, focus: a.focus, building: a.building });
  check('Kleros fit from matchLead', row['Pipeline'] === fit.pipeline && row['Fit score'] === fit.fitScore && row['Priority'] === fit.priority, [row['Pipeline'], row['Fit score'], row['Priority'], fit.pipeline, fit.fitScore, fit.priority]);

  const b = person({ x: 'not a handle!', linkedin: 'https://www.linkedin.com/company/kleros/' });
  app.post(b);
  check('invalid X and company LinkedIn dropped, check-in kept', rowOf(app, b.id) && cell(app, b.id, 'X') === '' && cell(app, b.id, 'LinkedIn') === '', rowOf(app, b.id));

  const s = person({ student: true, company: '', university: 'Example University', gradYear: '2031', position: 'Student', teamSize: '', url: '' });
  const r = app.post(s);
  const sr = rowOf(app, s.id) || {};
  check('student check-in ok', r.ok, r);
  check('student: Company = university, Role Student, Student Yes, year', sr['Company'] === 'Example University' && sr['Role'] === 'Student' && sr['Student'] === 'Yes' && String(sr['Graduation year']) === '2031',
    [sr['Company'], sr['Role'], sr['Student'], sr['Graduation year']]);
  check('student: research Skip, level Community', sr['Research status'] === 'Skip' && sr['Level'] === 'Community', [sr['Research status'], sr['Level']]);
  check('non-student: Student column not Yes', cell(app, a.id, 'Student') !== 'Yes', cell(app, a.id, 'Student'));
});

scenario('identity: every duplicate path and its answer', () => {
  const app = world();
  const a = person({ email: 'test.visitor.ana@gmail.com' });
  const ra = app.post(a);
  check('A claimed', ra.ok && !ra.claimed && cell(app, a.id, 'Claim') === 'Claimed', ra);
  const b = person({ email: 'TestVisitorAna+booth@googlemail.com' });
  const rb = app.post(b);
  const rowB = rowOf(app, b.id) || {};
  check('same email (gmail dots, +tag, googlemail): claimed email', rb.ok && rb.claimed === 'email' && rb.tier === '' && rb.tierIndex === 0, rb);
  check('B: Already claimed, reason email, Duplicate of A', rowB['Claim'] === 'Already claimed' && rowB['Claim reason'] === 'email' && rowB['Duplicate of'] === ra.ticket,
    [rowB['Claim'], rowB['Claim reason'], rowB['Duplicate of']]);
  check('B: research Skip, Returning visitor Yes, no tier', rowB['Research status'] === 'Skip' && rowB['Returning visitor'] === 'Yes' && rowB['Tier'] === '',
    [rowB['Research status'], rowB['Returning visitor'], rowB['Tier']]);
  check('A untouched', cell(app, a.id, 'Claim') === 'Claimed' && cell(app, a.id, 'Tier') === C0.merch.tiers[0].name, cell(app, a.id, 'Tier'));
  let v = verify(app, b.id);
  check('verify B: claimed email', v.ok && v.claimed === 'email' && !v.tier, v);

  const c = person({ x: '@tst_carl_x' }), d = person({ x: 'https://twitter.com/Tst_Carl_X' });
  const rc = app.post(c), rd = app.post(d);
  check('same X handle: review, reason x', !rc.claimed && rd.claimed === 'review' && cell(app, d.id, 'Claim') === 'Check at booth' && cell(app, d.id, 'Claim reason') === 'x' && cell(app, d.id, 'Duplicate of') === rc.ticket, [rc, rd]);
  check('same X handle: research stays Pending', cell(app, d.id, 'Research status') === 'Pending', cell(app, d.id, 'Research status'));

  const e = person({ linkedin: 'https://www.linkedin.com/in/tst-eva-example-0001/' }), f = person({ linkedin: 'linkedin.com/in/tst-eva-example-0001?trk=public' });
  const re = app.post(e), rf = app.post(f);
  check('same LinkedIn slug: review, reason linkedin', !re.claimed && rf.claimed === 'review' && cell(app, f.id, 'Claim reason') === 'linkedin' && cell(app, f.id, 'Duplicate of') === re.ticket, [re, rf]);

  const g = person({ name: 'Test: Gus Example', company: 'Acme Labs' }), h = person({ name: 'test: gus  example', company: 'ACME LABS' });
  const rg = app.post(g), rh = app.post(h);
  check('same name + company: review', !rg.claimed && rh.claimed === 'review', [rg, rh]);
  check('H: Check at booth, reason name', cell(app, h.id, 'Claim') === 'Check at booth' && cell(app, h.id, 'Claim reason') === 'name', [cell(app, h.id, 'Claim'), cell(app, h.id, 'Claim reason')]);
  v = verify(app, h.id);
  check('verify H: claimed review', v.ok && v.claimed === 'review', v);
  const g2 = person({ name: 'Test: Gus Example', company: 'Independent Gus Studio' });
  check('same name, other company: not a duplicate', !app.post(g2).claimed, 0);

  // Only Claimed / Check at booth rows count: a key seen only on an Already claimed row is not a duplicate.
  const j = person({ x: '@tst_jay_x' }), k = person({ email: j.email, x: '@tst_kay_x' }), l = person({ x: '@tst_kay_x' });
  app.post(j);
  const rk = app.post(k), rl = app.post(l);
  check('K already claimed by email', rk.claimed === 'email', rk);
  check('L shares a key only with an Already claimed row: Claimed, Returning visitor', !rl.claimed && cell(app, l.id, 'Claim') === 'Claimed' && cell(app, l.id, 'Returning visitor') === 'Yes',
    [rl, cell(app, l.id, 'Returning visitor')]);
  check('first-time visitor: Returning visitor empty', !cell(app, a.id, 'Returning visitor'), cell(app, a.id, 'Returning visitor'));
});

/* ----------------------------------------------------------- kiosk, closed */

scenario('kiosk: staff token', () => {
  const app = world();
  const K = app.state.props.KIOSK_KEY;
  check('kiosk action, right key', app.post({ action: 'kiosk', key: K }).ok === true, 0);
  let r = app.post({ action: 'kiosk', key: 'wrong' });
  check('kiosk action, wrong key', r.ok === false && r.error === 'unauthorised', r);
  r = app.post(person({ kiosk: 'wrong' }));
  check('check-in with a wrong kiosk token', r.ok === false && r.error === 'kiosk unauthorised', r);
  const a = person({ kiosk: K, email: 'kiosk.visitor@example.org' });
  r = app.post(a);
  check('kiosk check-in: Source kiosk', r.ok && cell(app, a.id, 'Source') === 'kiosk', [r, cell(app, a.id, 'Source')]);
  r = app.post(person({ kiosk: K, email: 'kiosk.visitor@example.org' }));
  check('kiosk check-in gets the duplicate check', r.ok && r.claimed === 'email', r);
});

scenario('closed: visitor actions answer closed and write nothing; keyed actions still work', () => {
  const app = world();
  const a = person();
  app.post(a);
  const rows = app.rows().length, hot = app.rows('Hot leads').length;
  [undefined, 'closed', 'anything'].forEach(status => {
    if (status === undefined) delete app.state.props.EVENT_STATUS; else app.state.props.EVENT_STATUS = status;
    const label = 'EVENT_STATUS ' + (status === undefined ? 'missing' : status);
    const r1 = app.post(person()), r2 = verify(app, a.id, { steps: { x: true } }), r3 = app.post(connectBody()), r4 = app.post({ action: 'kiosk', key: app.state.props.KIOSK_KEY });
    check(label + ': check-in, verify, connect, kiosk answer closed', [r1, r2, r3, r4].every(r => r.ok === true && r.closed === true), [r1, r2, r3, r4]);
  });
  check('no rows written while closed', app.rows().length === rows && app.rows('Hot leads').length === hot && cell(app, a.id, 'Followed X') !== 'Tapped', 0);
  const l = app.post({ action: 'leads', key: app.state.props.DASHBOARD_KEY });
  check('leads works while closed, says closed', l.ok && l.rows.length === rows && l.status === 'closed', [l.ok, l.status]);
  check('queue works while closed', app.post({ action: 'queue', key: app.state.props.AGENT_KEY }).ok, 0);
  const g = app.get({});
  check('doGet: service and status only', g.ok === true && g.service === 'kleros-booth' && g.status === 'closed' && !g.rows, g);
  app.state.props.EVENT_STATUS = 'open';
  check('doGet open', app.get({}).status === 'open', 0);
  check('doGet with a key returns no leads', !app.get({ key: app.state.props.DASHBOARD_KEY, action: 'leads' }).rows, 0);
  const h = app.post({}, { hook: 'ghost', secret: 'x' });
  check('?hook=ghost is gone', h.ok === false && h.error === 'gone', h);
});

/* ---------------------------------------------------------------- tiers */

scenario('tiers: two-tier ladder from config', () => {
  const tiers = [{ id: 'basic', name: 'Basic', color: '#7ff0e0', needs: ['checkin'], how: 'x', reward: 'x', short: 'x', img: [] },
                 { id: 'ready', name: 'Ready', color: '#f2c46d', needs: ['checkin', 'telegram', 'quiz'], how: 'x', reward: 'x', short: 'x', img: [] }];
  const app = world(ladder(tiers));
  app.state.props.TELEGRAM_BOT_TOKEN = TOKEN;
  const a = person();
  let r = app.post(a);
  check('check-in: Basic 1', r.tier === 'Basic' && r.tierIndex === 1, r);
  r = verify(app, a.id, { steps: { x: true, linkedin: true, quiz: true, wrong: 1 } });
  check('quiz without telegram: still Basic', r.tier === 'Basic' && r.steps && r.steps.quiz === true, r);
  app.state.tg.members[501] = 'member'; tgMsg(app, 501, '/start ' + a.id);
  r = verify(app, a.id, { tg: true });
  check('telegram + quiz: Ready 2', r.tier === 'Ready' && r.tierIndex === 2 && cell(app, a.id, 'Tier') === 'Ready', r);
  const l = app.post({ action: 'leads', key: app.state.props.DASHBOARD_KEY });
  check('leads lists the tier names', JSON.stringify(l.tiers) === '["Basic","Ready"]', l.tiers);
  const dash = app.tab('Dashboard');
  const text = dash ? dash.cells.map(row => (row || []).join(' ')).join(' ') : '';
  check('Dashboard has one row per tier', ['Basic tier', 'Ready tier'].every(t => text.indexOf(t) >= 0), text.slice(0, 400));
});

scenario('tiers: four-tier ladder with the connect step', () => {
  const T = (id, needs) => ({ id, name: id[0].toUpperCase() + id.slice(1), color: '#b77bff', needs, how: 'x', reward: 'x', short: 'x', img: [] });
  const app = world(ladder([T('one', ['checkin']), T('two', ['checkin', 'x', 'linkedin']), T('three', ['checkin', 'x', 'linkedin', 'telegram']),
    T('four', ['checkin', 'x', 'linkedin', 'telegram', 'connect'])]));
  app.state.props.TELEGRAM_BOT_TOKEN = TOKEN;
  const a = person();
  check('check-in: One', app.post(a).tier === 'One', 0);
  let r = verify(app, a.id, { steps: { x: true, linkedin: true } });
  check('x + linkedin: Two', r.tier === 'Two' && r.tierIndex === 2, r);
  app.state.tg.members[502] = 'member'; tgMsg(app, 502, '/start ' + a.id);
  r = verify(app, a.id, { tg: true });
  check('telegram: Three', r.tier === 'Three' && r.steps.telegram === true, r);
  r = app.post(connectBody({ checkin: a.id }));
  check('connect linked, no ticket in the answer', r.ok && !('ticket' in r) && cell(app, a.id, 'Wants call') === 'Yes', r);
  r = verify(app, a.id);
  check('connect step: Four', r.tier === 'Four' && r.tierIndex === 4 && r.steps.connect === true && cell(app, a.id, 'Tier') === 'Four', r);
});

/* ------------------------------------------------------- Ask Kleros docs */

scenario('docs: Telegram doc pack, one follow-up a week later, /stop', () => {
  const app = world();
  const st = app.state;
  st.props.TELEGRAM_BOT_TOKEN = TOKEN;
  const docs = () => app.tab('Doc requests');
  const H = app.globals().DOCS_HEADERS, at = h => H.indexOf(h);
  const rows = () => app.rows('Doc requests').map(o => H.map(h => o[h]));
  tgMsg(app, 501, '/start doc-agent-skills');
  app.run('telegramTick');
  let m = lastSent(app);
  check('pack sent with link buttons', m.chat === 501 && /add Kleros to my AI agent/.test(m.text) && /skills\.kleros\.io\/SKILL\.md/.test(m.text) && m.buttons, m);
  check('a row: Pending, topic, @user', rows().length === 1 && rows()[0][at('Follow-up')] === 'Pending' && rows()[0][at('Pack')] === 'agent-skills' && rows()[0][at('Telegram')] === '@user501', rows());
  tgMsg(app, 501, '/start doc-market-resolution');
  tgMsg(app, 777, '/start doc-nope');
  tgMsg(app, 888, '/start doc-become-juror');
  app.run('telegramTick');
  check('second topic joins the pending follow-up', rows()[1][at('Follow-up')] === 'With earlier request', rows());
  check('unknown pack: the docs page, no row', st.tg.sent.some(x => x.chat === 777 && /\/docs/.test(x.text)) && !rows().some(r => String(r[at('Telegram ID')]) === '777'), st.tg.sent);
  tgMsg(app, 888, '/stop');
  app.run('telegramTick');
  check('/stop: Stopped', rows().filter(r => String(r[at('Telegram ID')]) === '888').every(r => r[at('Follow-up')] === 'Stopped'), rows());
  const before = st.tg.sent.length;
  app.run('docFollowUps');
  check('nothing due yet: no follow-up', st.tg.sent.length === before, st.tg.sent.slice(before));
  app.rows('Doc requests').forEach(o => { docs().cells[o._row - 1][at('Follow-up due')] = new Date(Date.now() - 864e5); });
  app.run('docFollowUps');
  const fu = st.tg.sent.slice(before);
  check('one follow-up, both topics, to 501 only', fu.length === 1 && fu[0].chat === '501' && /Kleros Skills for agents/.test(fu[0].text) && /The Kleros oracle/.test(fu[0].text), fu);
  check('rows marked Sent', rows().filter(r => String(r[at('Telegram ID')]) === '501').every(r => /^Sent /.test(r[at('Follow-up')])), rows());
  app.run('docFollowUps');
  check('never twice', st.tg.sent.length === before + 1, st.tg.sent.slice(before));
  check('no lock held while talking to Telegram', st.tg.calls.filter(c => c.method === 'sendMessage').every(c => !c.lockHeld), 0);
});

scenario('docs: telegramSetup adds the daily follow-up; closeEvent warns and removes it', () => {
  const app = world();
  app.state.props.TELEGRAM_BOT_TOKEN = TOKEN;
  app.run('telegramSetup');
  check('daily docFollowUps trigger', app.state.triggers.some(t => t.handler === 'docFollowUps'), app.state.triggers.map(t => t.handler));
  tgMsg(app, 601, '/start doc-what-is-kleros');
  app.run('telegramTick');
  app.run('closeEvent');
  check('closeEvent warns about pending follow-ups', app.state.logs.some(l => /follow-ups are still pending/.test(l)), app.state.logs.slice(-5));
  check('closeEvent removes the daily trigger', !app.state.triggers.some(t => t.handler === 'docFollowUps'), app.state.triggers.map(t => t.handler));
});

/* -------------------------------------------------------------- telegram */

scenario('telegram: bot check, tiers, one account per check-in, no lock held', () => {
  const app = world();
  const st = app.state;
  st.props.TELEGRAM_BOT_TOKEN = TOKEN;
  const tiers = C0.merch.tiers;
  const tierFor = done => { const i = M.merchTier(done, tiers); return i ? tiers[i - 1].name : ''; };
  const a = person();
  app.post(a);
  let r = verify(app, a.id);
  check('idle: no telegram state yet', r.ok && r.telegram === '' && r.steps && r.steps.checkin === true && !r.steps.telegram, r);
  r = verify(app, a.id, { steps: { x: true, linkedin: true } });
  check('x + linkedin recorded', cell(app, a.id, 'Followed X') === 'Tapped' && cell(app, a.id, 'Followed LinkedIn') === 'Tapped', r);
  check('tier follows the ladder', r.tier === tierFor({ checkin: true, x: true, linkedin: true }), r);

  tgMsg(app, 111, '/start ' + a.id);
  r = verify(app, a.id, { tg: true });
  check('not a member yet', r.telegram === 'not_member', r);
  check('bot asked to join, with buttons', lastSent(app).chat === 111 && lastSent(app).buttons, lastSent(app));
  const gu = st.tg.calls.filter(c => c.method === 'getUpdates');
  check('getUpdates limit 10', gu.length && gu.every(c => c.payload.limit <= 10), gu.map(c => c.payload));
  check('offset saved', Number(st.props.TELEGRAM_OFFSET) === upd, [st.props.TELEGRAM_OFFSET, upd]);
  const cm = st.tg.calls.filter(c => c.method === 'getChatMember');
  check('group from config (@kleros)', cm.length && cm.every(c => c.payload.chat_id === '@' + C0.telegram.group.split('/').pop()), cm.map(c => c.payload.chat_id));

  st.tg.members[111] = 'member'; tgTap(app, 111);
  r = verify(app, a.id, { tg: true });
  check('joined', r.telegram === 'joined' && r.telegramUser === '@user111' && r.steps.telegram === true, r);
  check('tier after joining', r.tier === tierFor({ checkin: true, x: true, linkedin: true, telegram: true }), r);
  check('Leads Telegram cell = verified @username, ID stored', cell(app, a.id, 'Telegram') === '@user111' && String(cell(app, a.id, 'Telegram ID')) === '111',
    [cell(app, a.id, 'Telegram'), cell(app, a.id, 'Telegram ID')]);
  check('t: key added', String(cell(app, a.id, 'Identity keys')).split(/\s+/).indexOf('t:111') >= 0, cell(app, a.id, 'Identity keys'));
  check('callback answered', st.tg.calls.some(c => c.method === 'answerCallbackQuery'), 0);

  r = verify(app, a.id, { steps: { x: true, linkedin: true, quiz: true, wrong: 2 } });
  check('quiz: top tier', r.tier === tierFor({ checkin: true, x: true, linkedin: true, telegram: true, quiz: true }) && cell(app, a.id, 'Kleros 101') === 'Passed' && Number(cell(app, a.id, 'Quiz wrong picks')) === 2, r);
  const w0 = app.tab('Leads').writes;
  verify(app, a.id, { steps: { x: true, linkedin: true, quiz: true, wrong: 2 } });
  check('settled row: verify writes nothing', app.tab('Leads').writes === w0, app.tab('Leads').writes - w0);

  // Same Telegram account on a second check-in (new email): Already claimed, reason telegram.
  const tierA = cell(app, a.id, 'Tier');
  const c = person();
  app.post(c);
  tgMsg(app, 111, '/start ' + c.id);
  r = verify(app, c.id, { tg: true });
  check('same telegram: claimed telegram', r.claimed === 'telegram', r);
  check('C: Already claimed, reason telegram, Telegram check Already used', cell(app, c.id, 'Claim') === 'Already claimed' && cell(app, c.id, 'Claim reason') === 'telegram' && cell(app, c.id, 'Telegram check') === 'Already used',
    [cell(app, c.id, 'Claim'), cell(app, c.id, 'Claim reason'), cell(app, c.id, 'Telegram check')]);
  check('A keeps its tier', cell(app, a.id, 'Tier') === tierA && cell(app, a.id, 'Claim') === 'Claimed', cell(app, a.id, 'Tier'));

  // Stray /start, a group message, an unknown id: hi messages, the group is ignored.
  const before = st.tg.sent.length;
  tgMsg(app, 333, '/start'); tgMsg(app, 444, 'hello everyone', 'supergroup'); tgMsg(app, 555, '/start nosuchid');
  app.run('telegramTick');
  const sent = st.tg.sent.slice(before);
  check('stray /start and unknown id answered, group ignored', sent.length === 2 && !sent.some(s => s.chat === 444), sent);

  // Group lookup fails: error state and a retry button, then works.
  const e = person();
  app.post(e);
  st.tg.notAdmin = true; tgMsg(app, 666, '/start ' + e.id);
  r = verify(app, e.id, { tg: true });
  check('lookup fails: error, retry button', r.telegram === 'error' && lastSent(app).buttons, [r, lastSent(app)]);
  st.tg.notAdmin = false; st.tg.members[666] = 'member'; tgMsg(app, 666, '/check');
  r = verify(app, e.id, { tg: true });
  check('/check after the fix: joined', r.telegram === 'joined', r);

  // Telegram unreachable: the token never reaches a response.
  st.tg.down = true; tgMsg(app, 777, '/start ' + e.id);
  const raw = JSON.stringify(verify(app, e.id, { tg: true }));
  check('telegram down: ok, no token in the answer', raw.indexOf(TOKEN) < 0 && raw.indexOf('api.telegram.org') < 0 && JSON.parse(raw).ok, raw);
  st.tg.down = false;

  check('every Telegram call made with no lock held', st.tg.calls.every(x => !x.lockHeld), st.tg.calls.filter(x => x.lockHeld).map(x => x.method));
  check('replies sent with no lock held', st.tg.sent.every(x => !x.lockHeld), 0);
  check('no token in any log line', !st.logs.some(l => l.indexOf(TOKEN) >= 0), 0);

  delete st.props.TELEGRAM_BOT_TOKEN;
  const f = person();
  app.post(f);
  r = verify(app, f.id, { tg: true });
  check('no bot token: telegram offline', r.telegram === 'offline', r);
  check('no lock leaked', st.lockLeaks === 0, st.lockLeaks);
});

scenario('verify: unknown id, lock busy, row cache, one properties read', () => {
  const app = world();
  let r = verify(app, 'not-saved-yet-123');
  check('unknown id: pending', r.ok === true && r.pending === true, r);
  const a = person();
  app.post(a);
  const st = app.state;
  st.lockBusy = true;
  r = verify(app, a.id, { steps: { x: true } });
  check('lock busy: still answers', r.ok === true, r);
  check('lock busy: step write skipped', cell(app, a.id, 'Followed X') !== 'Tapped', cell(app, a.id, 'Followed X'));
  st.lockBusy = false;
  r = verify(app, a.id, { steps: { x: true } });
  check('lock free: step written', cell(app, a.id, 'Followed X') === 'Tapped' && r.steps.x === true, r);
  const b = person();
  app.post(b);
  st.cache['row:' + a.id] = { v: String((rowOf(app, b.id) || { _row: 3 })._row), exp: st.now + 3600e3 };
  r = verify(app, a.id);
  check('stale row cache entry is checked against Client ID', r.ok && r.steps && r.steps.x === true, r);
  st.propReads = { one: 0, all: 0 };
  verify(app, a.id, { steps: { linkedin: true } });
  check('verify reads Script properties once', st.propReads.all <= 1 && st.propReads.one === 0, st.propReads);
  st.propReads = { one: 0, all: 0 };
  app.post(person());
  check('check-in reads Script properties once', st.propReads.all <= 1 && st.propReads.one === 0, st.propReads);
  st.lockBusy = true;
  r = app.post(person());
  check('check-in with the lock busy: transient error, nothing written', r.ok === false && PERMANENT.indexOf(r.error) < 0, r);
  st.lockBusy = false;
});

/* --------------------------------------------------------------- connect */


scenario('connect: Hot leads row, linking by id, ticket and email, alerts', () => {
  const app = world();
  const st = app.state;
  let r = app.post(connectBody({ project: '=IMPORTXML("http://x")', name: '@Pat Example' }));
  check('saved, not linked', r.ok === true && !('ticket' in r), r);
  const hot = app.rows('Hot leads');
  const row = hot[hot.length - 1] || {};
  check('Status New, Event, Pipeline, owner', row['Status'] === 'New' && row['Event'] === C0.event && row['Pipeline'] && row['Follow-up owner'], row);
  check('Project link stored', row['Project link'] === 'agentra.example.org', row['Project link']);
  check('visitor text escaped', String(app.raw('Hot leads', row._row, 'Their project')).indexOf("'=") === 0 && String(app.raw('Hot leads', row._row, 'Name')).indexOf("'@") === 0,
    [app.raw('Hot leads', row._row, 'Their project'), app.raw('Hot leads', row._row, 'Name')]);
  const body = connectBody();
  app.post(body);
  const n = app.rows('Hot leads').length;
  r = app.post(body);
  check('same rid again: duplicate, no new row', r.ok && r.duplicate === true && app.rows('Hot leads').length === n, r);
  [['no link', { link: '' }], ['link without a dot', { link: 'agentra' }], ['link too long', { link: 'a.' + 'x'.repeat(300) }], ['no timing', { timing: '' }],
   ['no project', { project: '' }], ['no company', { company: '' }], ['no name', { name: '' }], ['bad email', { email: 'pat@gmail.con' }], ['no rid', { rid: '' }]]
    .forEach(([name, o]) => { const x = app.post(connectBody(o)); check('connect ' + name + ': invalid request', x.ok === false && x.error === 'invalid request', x); });

  const a = person({ email: 'linked.by.id@example.org' });
  app.post(a);
  r = app.post(connectBody({ checkin: a.id, email: 'other.address@example.org' }));
  check('linked by Client ID', r.ok && !('ticket' in r) && app.rows('Hot leads').some(x => x['Check-in ticket'] === cell(app, a.id, 'Ticket')), r);
  check('linked row: Wants call Yes, Priority recomputed', cell(app, a.id, 'Wants call') === 'Yes' && cell(app, a.id, 'Priority') === M.matchLead({ company: a.company, position: a.position, teamSize: a.teamSize, email: a.email, interests: a.interests, focus: a.focus, building: '', wantsCall: true }).priority,
    [cell(app, a.id, 'Wants call'), cell(app, a.id, 'Priority')]);
  const b = person();
  const rb = app.post(b);
  r = app.post(connectBody({ ticket: rb.ticket, email: 'someone.else@example.org' }));
  check('ticket with another email: Leads row untouched', r.ok && !('ticket' in r) && cell(app, b.id, 'Wants call') === 'No', [r, cell(app, b.id, 'Wants call')]);
  r = app.post(connectBody({ ticket: rb.ticket, email: b.email.toUpperCase() }));
  check('linked by ticket and the same email', r.ok && !('ticket' in r) && cell(app, b.id, 'Wants call') === 'Yes', [r, cell(app, b.id, 'Wants call')]);
  const c = person({ email: 'testvisitorzed@gmail.com' });
  const rc = app.post(c);
  const before = rowOf(app, c.id) || {};
  r = app.post(connectBody({ email: 'Test.Visitor.Zed+connect@gmail.com' }));
  check('email only: no ticket in the answer', r.ok && !('ticket' in r), r);
  const linked = app.rows('Hot leads').filter(x => x['Check-in ticket'] === rc.ticket);
  check('email only: Hot leads row carries the check-in ticket for staff', linked.length === 1, linked.length);
  check('email only: Leads row untouched (Wants call, Priority)', cell(app, c.id, 'Wants call') === 'No' && cell(app, c.id, 'Priority') === before['Priority'],
    [cell(app, c.id, 'Wants call'), cell(app, c.id, 'Priority'), before['Priority']]);

  st.props.TELEGRAM_BOT_TOKEN = TOKEN; st.props.ALERT_CHAT_ID = '-1009999';
  const sent0 = st.tg.sent.length;
  app.post(connectBody({ name: 'Robin Example', email: 'robin@example.org', telegram: '@tst_robin_secret' }));
  const alert = st.tg.sent.slice(sent0).find(s => String(s.chat) === '-1009999');
  check('alert sent to ALERT_CHAT_ID', alert && /^New Connect request: Robin, /.test(alert.text), st.tg.sent.slice(sent0));
  check('alert has no email or handle, sent after the lock', alert && alert.text.indexOf('robin@example.org') < 0 && alert.text.indexOf('tst_robin_secret') < 0 && !alert.lockHeld, alert);
  check('no lock leaked', st.lockLeaks === 0, st.lockLeaks);
});

/* ------------------------------------------------------- redeem button */

scenario('redeem: the hold-to-hand-over button on the ticket', () => {
  const app = world();
  const a = person({ email: 'redeem.one@example.org' }), b = person({ email: 'redeem.one@example.org' });
  const g = person({ name: 'Test: Redeem Twin', company: 'Twin Labs' }), h = person({ name: 'Test: Redeem Twin', company: 'Twin Labs' });
  app.post(a); app.post(b); app.post(g); app.post(h);
  let r = app.post({ action: 'verify', id: a.id });
  check('not given before the press', r.ok === true && r.given === false, r);
  r = app.post({ action: 'redeem', id: a.id });
  check('redeem: given, no key needed', r.ok === true && r.given === true && cell(app, a.id, 'Merch given') === true, r);
  r = app.post({ action: 'verify', id: a.id });
  check('every later look says given', r.ok === true && r.given === true, r);
  r = app.post({ action: 'redeem', id: a.id });
  check('pressed twice: still fine, still given', r.ok === true && r.given === true, r);
  r = app.post({ action: 'redeem', id: b.id });
  check('Already claimed: refused', r.ok === false && /^Already claimed/.test(r.error) && cell(app, b.id, 'Merch given') !== true, r);
  r = app.post({ action: 'redeem', id: h.id });
  check('Check at booth: staff pressed, now Claimed and given', r.ok === true && r.given === true && cell(app, h.id, 'Claim') === 'Claimed', r);
  r = app.post({ action: 'redeem', id: 'nobody-here-2' });
  check('unknown id: ticket not found', r.ok === false && r.error === 'ticket not found', r);
  check('no lock leaked', app.state.lockLeaks === 0, app.state.lockLeaks);
});

/* ------------------------------------------------------- merch desk, hot */

scenario('merch desk and hot flag', () => {
  const app = world();
  const st = app.state, DK = st.props.DASHBOARD_KEY, AK = st.props.AGENT_KEY;
  const a = person({ email: 'desk.one@example.org' }), b = person({ email: 'desk.one@example.org' });
  const g = person({ name: 'Test: Desk Twin', company: 'Twin Labs' }), h = person({ name: 'Test: Desk Twin', company: 'Twin Labs' });
  const ra = app.post(a); app.post(b); app.post(g); app.post(h);
  let r = app.post({ action: 'merch', key: DK, id: a.id, value: true });
  check('give merch by client id', r.ok === true && cell(app, a.id, 'Merch given') === true, r);
  r = app.post({ action: 'merch', key: DK, id: ra.ticket, value: false });
  check('undo by ticket', r.ok === true && cell(app, a.id, 'Merch given') === false, r);
  r = app.post({ action: 'merch', key: DK, id: b.id, value: true });
  check('Already claimed refused', r.ok === false && /^Already claimed/.test(r.error) && cell(app, b.id, 'Merch given') !== true, r);
  check('Check at booth before the desk', cell(app, h.id, 'Claim') === 'Check at booth' && cell(app, h.id, 'Tier') === '', [cell(app, h.id, 'Claim'), cell(app, h.id, 'Tier')]);
  r = app.post({ action: 'merch', key: DK, id: h.id, value: true });
  check('Check at booth: given, now Claimed with a tier', r.ok === true && cell(app, h.id, 'Claim') === 'Claimed' && cell(app, h.id, 'Tier') === C0.merch.tiers[0].name && cell(app, h.id, 'Merch given') === true,
    [r, cell(app, h.id, 'Claim'), cell(app, h.id, 'Tier')]);
  r = app.post({ action: 'merch', key: DK, id: 'nobody-here-1', value: true });
  check('unknown id: ticket not found', r.ok === false && r.error === 'ticket not found', r);
  r = app.post({ action: 'merch', key: AK, id: a.id, value: true });
  check('agent key cannot use the desk', r.ok === false && r.error === 'unauthorised', r);
  r = app.post({ action: 'merch', key: 'nope', id: a.id, value: true });
  check('wrong key', r.ok === false && r.error === 'unauthorised', r);

  const c = person();
  app.post(c);
  r = app.post({ action: 'hot', key: DK, id: c.id, by: 'Sam' });
  check('hot: ok', r.ok === true, r);
  check('hot: Wants call Yes, Assigned to, Team notes prefix', cell(app, c.id, 'Wants call') === 'Yes' && cell(app, c.id, 'Assigned to') === 'Sam' && String(cell(app, c.id, 'Team notes')).indexOf('Flagged at booth by Sam. ') === 0,
    [cell(app, c.id, 'Wants call'), cell(app, c.id, 'Assigned to'), cell(app, c.id, 'Team notes')]);
  check('hot: rematched (focus + wants call = Hot)', cell(app, c.id, 'Priority') === 'Hot', cell(app, c.id, 'Priority'));
  app.post({ action: 'hot', key: DK, id: c.id, by: 'Alex' });
  check('hot again: Assigned to kept', cell(app, c.id, 'Assigned to') === 'Sam', cell(app, c.id, 'Assigned to'));
  r = app.post({ action: 'hot', key: AK, id: c.id, by: 'Sam' });
  check('hot: agent key refused', r.ok === false && r.error === 'unauthorised', r);
});

/* ------------------------------------------------------- keys, injection */

scenario('keys split: dashboard, agent, kiosk', () => {
  const app = world();
  const RCOLS = app.post({ action: 'queue', key: app.state.props.AGENT_KEY }).researchColumns || [];
  const st = app.state, DK = st.props.DASHBOARD_KEY, AK = st.props.AGENT_KEY, KK = st.props.KIOSK_KEY;
  const a = person();
  const ra = app.post(a);
  app.post(person({ student: true, company: '', university: 'Example University', gradYear: '2031', position: 'Student', teamSize: '' }));
  let l = app.post({ action: 'leads', key: DK });
  check('leads: rows by header, event, status, version, tiers', l.ok && l.rows.length === 2 && l.rows[0]['Ticket'] === ra.ticket && l.event === C0.event && l.status === 'open' &&
    l.matchingVersion === M.MATCHING_VERSION && JSON.stringify(l.tiers) === JSON.stringify(C0.merch.tiers.map(t => t.name)), [l.ok, l.event, l.status, l.matchingVersion, l.tiers]);
  [AK, KK, 'nope', ''].forEach((k, i) => { const x = app.post({ action: 'leads', key: k }); check('leads refused with key #' + i, x.ok === false && x.error === 'unauthorised', x); });
  let q = app.post({ action: 'queue', key: AK, limit: 10 });
  check('queue with the agent key: Pending only (student skipped)', q.ok && q.rows.length === 1 && q.rows[0]['Ticket'] === ra.ticket && Array.isArray(q.researchColumns) && q.lists && q.matchingVersion === M.MATCHING_VERSION,
    [q.ok, q.rows && q.rows.length]);
  const qr = (q.rows && q.rows[0]) || {};
  check('queue with the agent key: no contact or system ids, email domain only',
    ['Email', 'Telegram', 'Telegram account', 'Telegram ID', 'Client ID', 'Identity keys', 'Client time'].every(h => !(h in qr)) && qr['Email domain'] === a.email.split('@')[1] &&
    qr['Name'] === a.name && qr['Company'] === a.company && RCOLS.every(h => h in qr) && JSON.stringify(q).indexOf(a.email) < 0 && JSON.stringify(q).indexOf(a.id) < 0, Object.keys(qr));
  const qd = app.post({ action: 'queue', key: DK });
  check('queue with the dashboard key: full rows', qd.ok && qd.rows[0]['Email'] === a.email && qd.rows[0]['Client ID'] === a.id, qd.ok);
  check('queue refused with the kiosk key', app.post({ action: 'queue', key: KK }).error === 'unauthorised', 0);
  let e = app.post({ action: 'enrich', key: AK, ticket: ra.ticket, agent: '=HYPERLINK("http://x","y")', note: '@note\tx',
    fields: { 'Confidence': 'High', 'Company summary': '+cmd|x', 'Ticket': 'HACKED', 'Name': 'HACKED', 'Research status': 'Done' } });
  check('enrich: research columns only', e.ok && e.written.indexOf('Confidence') >= 0 && e.written.indexOf('Ticket') < 0 && cell(app, a.id, 'Ticket') === ra.ticket && cell(app, a.id, 'Name') === a.name, e);
  const row = (rowOf(app, a.id) || {})._row;
  check('enrich: text escaped', String(app.raw('Leads', row, 'Company summary')).indexOf("'+") === 0, app.raw('Leads', row, 'Company summary'));
  const log = app.rows('Agent log');
  const last = log[log.length - 1] || {};
  const hdr = app.headers('Agent log');
  const agentRaw = app.raw('Agent log', last._row, hdr[1]), noteRaw = app.raw('Agent log', last._row, hdr[5]);
  check('Agent log: agent and note escaped', String(agentRaw).indexOf("'=") === 0 && String(noteRaw).indexOf("'@") === 0, [agentRaw, noteRaw]);
  e = app.post({ action: 'enrich', key: DK, ticket: ra.ticket, fields: { Confidence: 'Low' } });
  check('enrich refused with the dashboard key', e.ok === false && e.error === 'unauthorised', e);
});

scenario('injection: tab, carriage return, formulas stay text', () => {
  const app = world();
  const a = person({ name: '\tTab Name', company: '\r=1+1 Corp', building: '=IMPORTXML("http://x","//a")', url: '-2+3.example.org' });
  const r = app.post(a);
  check('check-in ok', r.ok, r);
  const row = (rowOf(app, a.id) || {})._row;
  ['Name', 'Company', 'Working on'].forEach(h => {
    const raw = app.raw('Leads', row, h);
    check(h + ' stored as text', typeof raw === 'string' && raw[0] === "'", raw);
  });
  check('no formula landed in Leads', Object.keys(app.tab('Leads').formulas).every(k => +k.split(',')[0] < 3), Object.keys(app.tab('Leads').formulas).slice(0, 5));
});

/* --------------------------------------------- rotate, close, new edition */

scenario('rotateKeys, showKeys, closeEvent', () => {
  const app = world();
  const st = app.state;
  st.props.TELEGRAM_BOT_TOKEN = TOKEN; st.props.TELEGRAM_OFFSET = '42'; st.props.GHOST_WEBHOOK_SECRET = 'ghost-secret-test-0123456789';
  st.props.GHOST_HOOK_LOG = '[]'; st.props.BLOG_GATE = 'off'; st.props.ADMIN_KEY = 'old-admin-key-test';
  app.run('telegramSetup');
  check('telegramSetup installs telegramTick', st.triggers.some(t => t.handler === 'telegramTick'), st.triggers);
  const old = [st.props.DASHBOARD_KEY, st.props.AGENT_KEY, st.props.KIOSK_KEY];
  st.logs = [];
  app.run('rotateKeys');
  const now = [st.props.DASHBOARD_KEY, st.props.AGENT_KEY, st.props.KIOSK_KEY];
  check('rotateKeys: three new 64-hex keys', now.every((k, i) => /^[0-9a-f]{64}$/.test(k) && k !== old[i]) && new Set(now).size === 3, now.map(k => String(k).length));
  check('rotateKeys: ADMIN_KEY deleted', !('ADMIN_KEY' in st.props), Object.keys(st.props));
  check('rotateKeys: one plain log line, no key', st.logs.length >= 1 && st.logs.some(l => /Keys rotated/.test(l)) && !st.logs.some(l => old.concat(now).some(k => l.indexOf(k) >= 0)), st.logs);
  st.logs = []; st.alerts = [];
  app.run('showKeys');
  check('showKeys: keys in a UI alert, not the log', now.every(k => st.alerts.join('\n').indexOf(k) >= 0) && !st.logs.some(l => now.some(k => l.indexOf(k) >= 0)), [st.alerts.length, st.logs]);

  st.props.ADMIN_KEY = 'old-admin-key-test';
  st.logs = [];
  const secrets = [TOKEN, 'ghost-secret-test-0123456789', 'old-admin-key-test'].concat(now);
  app.run('closeEvent');
  check('closeEvent: telegramTick triggers gone, onOpen kept', !st.triggers.some(t => t.handler === 'telegramTick') && st.triggers.some(t => t.handler === 'onOpen'), st.triggers);
  check('closeEvent: the six properties deleted', ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_OFFSET', 'GHOST_WEBHOOK_SECRET', 'GHOST_HOOK_LOG', 'BLOG_GATE', 'ADMIN_KEY'].every(k => !(k in st.props)), Object.keys(st.props));
  check('closeEvent: status closed', st.props.EVENT_STATUS === 'closed', st.props.EVENT_STATUS);
  check('closeEvent: keys rotated', ['DASHBOARD_KEY', 'AGENT_KEY', 'KIOSK_KEY'].every((k, i) => /^[0-9a-f]{64}$/.test(st.props[k]) && st.props[k] !== now[i]), 0);
  const all = secrets.concat([st.props.DASHBOARD_KEY, st.props.AGENT_KEY, st.props.KIOSK_KEY]);
  check('closeEvent: no secret in any log line', !st.logs.some(l => all.some(s => l.indexOf(s) >= 0)), st.logs);
  check('closeEvent: says to revoke the token in @BotFather', st.logs.some(l => /BotFather/.test(l)), st.logs);
  check('closeEvent: visitor actions now closed', app.post(person()).closed === true, 0);
  let ok = true;
  try { app.run('closeEvent'); } catch (e) { ok = false; }
  check('closeEvent: idempotent', ok && st.props.EVENT_STATUS === 'closed', 0);
  app.run('openEvent');
  check('openEvent', st.props.EVENT_STATUS === 'open', st.props.EVENT_STATUS);
});

scenario('newEdition: refuses the same event; builds a fresh Sheet for a new one', () => {
  const app = world();
  const st = app.state;
  const first = st.props.SHEET_ID;
  app.post(person());
  st.logs = [];
  app.run('newEdition');
  check('same event: refused', st.props.SHEET_ID === first && Object.keys(st.spreadsheets).length === 1 && st.logs.some(l => /update site\/config\.js first/.test(l)), st.logs);

  st.props.FOLDER_ID = 'folder-next';
  const keys = [st.props.DASHBOARD_KEY, st.props.AGENT_KEY, st.props.KIOSK_KEY];
  const oldRows = JSON.stringify(st.spreadsheets[first].sheets.map(s => [s.name, s.cells]));
  const next = E.load(E.bundle("KLEROS_BOOTH_CONFIG.edition = 'Devcon Test'; KLEROS_BOOTH_CONFIG.city = 'Exampleville'; KLEROS_BOOTH_CONFIG.event = 'Devcon Test Exampleville'; KLEROS_BOOTH_CONFIG.blog.label = 'Devcon Test booth';"), st);
  st.logs = [];
  next.run('newEdition');
  const id = st.props.SHEET_ID, ss = st.spreadsheets[id];
  check('new Sheet made', id && id !== first && ss, Object.keys(st.spreadsheets));
  check('new Sheet named for the new edition, in FOLDER_ID', ss && ss.name === 'Kleros Devcon Test · Booth Leads Database' && st.files[id].parents[0] === 'folder-next', ss && [ss.name, st.files[id].parents]);
  check('SHEET_EVENT, EVENT_STATUS', st.props.SHEET_EVENT === 'Devcon Test Exampleville' && st.props.EVENT_STATUS === 'open', [st.props.SHEET_EVENT, st.props.EVENT_STATUS]);
  check('keys rotated', keys.every((k, i) => [st.props.DASHBOARD_KEY, st.props.AGENT_KEY, st.props.KIOSK_KEY][i] !== k), 0);
  check('old Sheet untouched', JSON.stringify(st.spreadsheets[first].sheets.map(s => [s.name, s.cells])) === oldRows, 0);
  check('new Sheet: empty Leads with the spec headers', next.rows().length === 0 && next.headers().filter(Boolean).length === SPEC_HEADERS.length, next.rows().length);
  check('onOpen for the new Sheet too', st.triggers.filter(t => t.handler === 'onOpen').map(t => t.sourceId).sort().join() === [first, id].sort().join(), st.triggers);
  check('logs the new Sheet URL, no keys', st.logs.some(l => l.indexOf(id) >= 0) && !st.logs.some(l => [st.props.DASHBOARD_KEY, st.props.AGENT_KEY, st.props.KIOSK_KEY].some(k => l.indexOf(k) >= 0)), st.logs);
  const p = person();
  const r = next.post(p);
  check('check-in lands in the new Sheet with the new event', r.ok && next.rows().length === 1 && next.rows()[0]['Event'] === 'Devcon Test Exampleville', r);
  // No tab of the new Sheet mentions the old edition (titles, Read me, Dashboard come from config).
  const text = ss.sheets.map(s => s.cells.map(row => (row || []).join(' ')).join(' ') + ' ' + Object.values(s.formulas).join(' ')).join(' ');
  check('no old edition text in the new Sheet', [C0.edition, C0.city, C0.venue].filter(Boolean).every(w => text.indexOf(w) < 0), [C0.edition, C0.city].filter(w => text.indexOf(w) >= 0));
});

scenario('a Sheet from older code (no SHEET_EVENT): closeEvent pins it, newEdition refuses until then', () => {
  const app = world();
  const st = app.state, first = st.props.SHEET_ID;
  delete st.props.SHEET_EVENT;
  st.logs = [];
  app.run('newEdition');
  check('newEdition refused while SHEET_EVENT is missing', st.props.SHEET_ID === first && Object.keys(st.spreadsheets).length === 1 && st.props.EVENT_STATUS === 'open' &&
    st.logs.some(l => /closeEvent\(\)/.test(l)), [Object.keys(st.spreadsheets).length, st.logs]);
  app.run('closeEvent');
  check('closeEvent sets SHEET_EVENT to this event', st.props.SHEET_EVENT === C0.event && st.props.EVENT_STATUS === 'closed', [st.props.SHEET_EVENT, st.props.EVENT_STATUS]);
  st.logs = [];
  app.run('newEdition');
  check('newEdition with the same config: refused, still closed', st.props.SHEET_ID === first && Object.keys(st.spreadsheets).length === 1 && st.props.EVENT_STATUS === 'closed', [st.props.EVENT_STATUS, st.logs]);
});

scenario('setup with next edition\'s config on last edition\'s Sheet: refused, nothing renamed', () => {
  const app = world();
  const st = app.state, first = st.props.SHEET_ID, ss = st.spreadsheets[first];
  app.post(person());
  app.run('closeEvent');
  const name = ss.name, cells = JSON.stringify(ss.sheets.map(s => [s.name, s.cells])), tz = ss.tz;
  const next = E.load(E.bundle("KLEROS_BOOTH_CONFIG.edition = 'Devcon Test'; KLEROS_BOOTH_CONFIG.city = 'Exampleville'; KLEROS_BOOTH_CONFIG.event = 'Devcon Test Exampleville'; KLEROS_BOOTH_CONFIG.timeZone = 'Europe/Paris'; KLEROS_BOOTH_CONFIG.privacy.deleteBy = '1 Jan 2099';"), st);
  st.logs = [];
  next.run('setup');
  check('setup refused, says to run newEdition', st.logs.some(l => /run newEdition\(\) for Devcon Test Exampleville/.test(l)), st.logs);
  check('old Sheet keeps its name, time zone and every cell', ss.name === name && ss.tz === tz && tz === C0.timeZone && JSON.stringify(ss.sheets.map(s => [s.name, s.cells])) === cells, [ss.name, ss.tz]);
  check('still closed, same SHEET_EVENT', st.props.EVENT_STATUS === 'closed' && st.props.SHEET_EVENT === C0.event, [st.props.EVENT_STATUS, st.props.SHEET_EVENT]);
});

/* ------------------------------------------------ last edition's layout */

function oldWorld() {
  const st = E.newState();
  const ss = E.newSpreadsheet(st, 'Old edition');
  const leads = ss.sheets[0];
  leads.name = 'Leads'; leads.maxCols = 60;
  let c = 1;
  OLD_GROUPS.forEach(([g, cols]) => { E.store(leads, 1, c, g); cols.forEach((h, i) => E.store(leads, 2, c + i, h)); c += cols.length; });
  const H = [].concat(...OLD_GROUPS.map(g => g[1]));
  const put = (r, o) => H.forEach((h, i) => { if (o[h] !== undefined) E.store(leads, r, i + 1, o[h]); });
  put(3, { 'Ticket': 'K-AAAAAA', 'Name': 'Old Visitor One', 'Company': 'Old Co (example)', 'Role': 'Engineer / Developer', 'Seniority': 'Individual contributor',
    'Email': 'one@example.org', 'Research status': 'Pending', 'Priority rank': 2, 'Level rank': 3, 'Fit score': 40, 'Client ID': 'old-client-0001', 'Claim': 'Claimed', 'Tier': 'Teal', 'Merch given': false });
  put(4, { 'Ticket': 'K-BBBBBB', 'Name': 'Old Visitor Two', 'Company': 'Old Co (example)', 'Role': 'Student', 'Seniority': 'Student / Early career',
    'Email': 'two@example.org', 'Research status': 'Done', 'Priority rank': 3, 'Level rank': 4, 'Fit score': 10, 'Client ID': 'old-client-0002', 'Claim': 'Already claimed', 'Merch given': false });
  for (let r = 5; r <= 12; r++) E.store(leads, r, H.indexOf('Merch given') + 1, false);   // pre-formatted checkboxes
  const hot = E.newSheetModel('Hot leads');
  ['Sent at', 'Name', 'Company', 'Role', 'Email', 'Telegram', 'LinkedIn', 'Wants to talk about', 'Their project', 'Timing', 'Reach them by', 'Talked to at the booth',
    'Check-in ticket', 'Follow-up owner', 'Status', 'Team notes', 'Request ID'].forEach((h, i) => E.store(hot, 1, i + 1, h));
  const log = E.newSheetModel('Agent log');
  ['Time', 'Agent', 'Ticket', 'Action', 'Fields written', 'Notes'].forEach((h, i) => E.store(log, 1, i + 1, h));
  const ranked = E.newSheetModel('Ranked leads');
  E.store(ranked, 1, 1, 'Rank');
  ss.sheets.push(hot, log, ranked);
  Object.assign(st.props, { SHEET_ID: ss.id, SHEET_EVENT: C0.event, EVENT_STATUS: 'closed', DASHBOARD_KEY: 'dash-key-test', AGENT_KEY: 'agent-key-test', KIOSK_KEY: 'kiosk-key-test' });
  return E.load(E.bundle(), st);
}

scenario('last edition\'s Sheet: dashboard, queue, enrich and merch work read-only on the old columns', () => {
  const app = oldWorld();
  const leads = app.tab('Leads');
  const head = JSON.stringify([1, 2].map(r => Array.from({ length: 60 }, (_, i) => E.valueAt(leads, r, i + 1))));
  const l = app.post({ action: 'leads', key: 'dash-key-test' });
  check('leads: both rows by header name', l.ok && l.rows.length === 2 && l.rows[0]['Ticket'] === 'K-AAAAAA' && l.rows[1]['Seniority'] === 'Student / Early career', l.ok ? l.rows.length : l);
  const q = app.post({ action: 'queue', key: 'agent-key-test' });
  check('queue: the Pending row', q.ok && q.rows.length === 1 && q.rows[0]['Ticket'] === 'K-AAAAAA', q.ok ? q.rows.length : q);
  const e = app.post({ action: 'enrich', key: 'agent-key-test', ticket: 'K-AAAAAA', agent: 'test-agent', fields: { 'Confidence': 'Medium', 'Research status': 'Done' } });
  check('enrich writes the old research columns', e.ok && app.rows()[0]['Confidence'] === 'Medium', e);
  check('enrich logged', app.rows('Agent log').length === 1, app.rows('Agent log').length);
  const m = app.post({ action: 'merch', key: 'dash-key-test', id: 'old-client-0001', value: true });
  check('merch desk', m.ok && app.rows()[0]['Merch given'] === true, m);
  const m2 = app.post({ action: 'merch', key: 'dash-key-test', id: 'K-BBBBBB', value: true });
  check('merch desk refuses Already claimed', m2.ok === false && /^Already claimed/.test(m2.error), m2);
  check('no column added, headers unchanged', leads.maxCols === 60 && JSON.stringify([1, 2].map(r => Array.from({ length: 60 }, (_, i) => E.valueAt(leads, r, i + 1)))) === head, leads.maxCols);
  check('Ranked leads tab kept', !!app.tab('Ranked leads'), 0);
  check('visitor actions closed', app.post(person()).closed === true, 0);
});

/* ------------------------------------------------------ examples, burst */

scenario('examples go through the normal check-in path', () => {
  const app = world();
  app.post(person({ name: 'Test: Keep me out' }));
  app.run('loadExamples');
  const ex = app.rows().filter(r => r['Source'] === 'example');
  check('examples loaded with server tickets and this event', ex.length >= 1 && ex.every(r => TICKET.test(r['Ticket']) && /^Example: /.test(r['Name']) && r['Event'] === C0.event), ex.map(r => [r['Ticket'], r['Name'], r['Event']]));
  app.post(person({ name: 'Real Person Example' }));
  app.run('deleteExamples');
  const left = app.rows();
  check('deleteExamples removes examples and Test: rows only', left.length === 1 && left[0]['Name'] === 'Real Person Example', left.map(r => r['Name']));
});

scenario('burst: 50 check-ins, every row saved, tickets unique', () => {
  const app = world();
  const t0 = Date.now();
  const res = [];
  for (let i = 0; i < 50; i++) res.push(app.post(person()));
  const rows = app.rows();
  check('50 ok answers', res.every(r => r.ok && TICKET.test(r.ticket)), res.filter(r => !r.ok).slice(0, 3));
  check('50 rows', rows.length === 50, rows.length);
  check('50 unique tickets', new Set(rows.map(r => r['Ticket'])).size === 50, 0);
  check('all Claimed', rows.every(r => r['Claim'] === 'Claimed'), 0);
  check('no lock leaked', app.state.lockLeaks === 0, app.state.lockLeaks);
  if (process.env.VERBOSE) console.log('     burst took ' + (Date.now() - t0) + ' ms in the fake');
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
