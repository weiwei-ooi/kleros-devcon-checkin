// Same requests against two backend bundles, side by side: for checking that a refactor changed nothing.
//   bash scripts/apps-script-bundle.sh > /tmp/before.gs     (before the change)
//   bash scripts/apps-script-bundle.sh > /tmp/after.gs      (after it)
//   node tests/parity.js /tmp/before.gs /tmp/after.gs
// Tickets, ids, keys and times are blanked before comparing. Exits 1 when any answer differs.
'use strict';
const fs = require('fs');
const E = require('./gas-env');

const person = (id, o) => Object.assign({ id, ts: '2001-01-01T00:00:00.000Z', ticket: 'K-ABCDEF', student: false, name: 'Test: Parity ' + id, company: 'Parity Labs',
  university: '', gradYear: '', position: 'Engineer / Developer', teamSize: '2–10', url: '', email: id + '@example.org', linkedin: '', x: '',
  focus: 'Disputes for AI Agents', interests: ['Disputes for AI Agents'], building: '', newsletter: false, kiosk: '' }, o || {});

// [name, prepare(app), request(app)]
const CASES = [
  ['bad json', null, a => a.post('nope')],
  ['null body', null, a => a.post('null')],
  ['empty object', null, a => a.post({})],
  ['GET', null, a => a.get({})],
  ['GET with key', null, a => a.get({ key: a.state.props.DASHBOARD_KEY })],
  ['ghost hook', null, a => a.post({}, { hook: 'ghost', secret: 'x' })],
  ['check-in', null, a => a.post(person('parity-0001'))],
  ['check-in, same id', a => a.post(person('parity-0001')), a => a.post(person('parity-0001'))],
  ['check-in, same email', a => a.post(person('parity-0001')), a => a.post(person('parity-0002', { email: 'parity-0001@example.org' }))],
  ['check-in, bad email', null, a => a.post(person('parity-0003', { email: 'x@gmail.con' }))],
  ['check-in, student', null, a => a.post(person('parity-0004', { student: true, company: '', university: 'Example University', gradYear: '2031', position: 'Student', teamSize: '' }))],
  ['check-in, lock busy', a => { a.state.lockBusy = true; }, a => a.post(person('parity-0005'))],
  ['check-in, closed', a => { a.state.props.EVENT_STATUS = 'closed'; }, a => a.post(person('parity-0006'))],
  ['verify, unknown id', null, a => a.post({ action: 'verify', id: 'nobody-0001' })],
  ['verify, steps', a => a.post(person('parity-0007')), a => a.post({ action: 'verify', id: 'parity-0007', steps: { x: true, linkedin: true, quiz: true, wrong: 1 } })],
  ['kiosk, wrong key', null, a => a.post({ action: 'kiosk', key: 'nope' })],
  ['leads, wrong key', null, a => a.post({ action: 'leads', key: 'nope' })],
  ['leads', a => a.post(person('parity-0008')), a => a.post({ action: 'leads', key: a.state.props.DASHBOARD_KEY })],
  ['queue', a => a.post(person('parity-0009')), a => a.post({ action: 'queue', key: a.state.props.AGENT_KEY })],
  ['enrich, unknown ticket', null, a => a.post({ action: 'enrich', key: a.state.props.AGENT_KEY, ticket: 'K-NONONO', fields: {} })],
  ['merch, unknown', null, a => a.post({ action: 'merch', key: a.state.props.DASHBOARD_KEY, id: 'nobody-0002', value: true })],
  ['merch', a => a.post(person('parity-0010')), a => a.post({ action: 'merch', key: a.state.props.DASHBOARD_KEY, id: 'parity-0010', value: true })],
  ['connect, invalid', null, a => a.post({ action: 'connect', rid: 'r1', name: 'X' })],
  ['connect', null, a => a.post({ action: 'connect', rid: 'parity-r2', name: 'Pat Example', company: 'Parity Labs', email: 'pat@example.org', topics: ['A pilot or test case'],
    project: 'Parity project', link: 'parity.example.org', timing: 'Ready now', reach: 'Email', met: '', checkin: '', ticket: '' })],
];

const blank = s => String(s)
  .replace(/K-[A-Z0-9]{6}/g, 'K-XXXXXX')
  .replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z/g, 'TIME')
  .replace(/[0-9a-f]{32,}/g, 'KEY');

function run(file) {
  const src = fs.readFileSync(file, 'utf8');
  return CASES.map(([name, prep, fn]) => {
    const app = E.load(src, E.newState());
    let out;
    try {
      app.run('setup');
      if (prep) prep(app);
      out = JSON.stringify(fn(app));
    } catch (e) { out = 'THREW ' + String(e && e.message || e); }
    return [name, blank(out)];
  });
}

if (process.argv.length < 4) { console.log('usage: node tests/parity.js before.gs after.gs'); process.exit(2); }
const a = run(process.argv[2]), b = run(process.argv[3]);
let same = 0;
a.forEach(([n, o], i) => {
  const eq = o === b[i][1];
  same += eq;
  console.log((eq ? 'same ' : 'DIFF ') + n.padEnd(24) + ' ' + b[i][1].slice(0, 160) + (eq ? '' : '\n' + ' '.repeat(30) + '(was ' + o.slice(0, 160) + ')'));
});
console.log(same + '/' + a.length + ' identical');
process.exit(same === a.length ? 0 : 1);
