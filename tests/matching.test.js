// site/matching.js: tables that must line up, the form rule helpers on fixed cases, scoring rules, and the
// generated Apps Script copies.
//   node tests/matching.test.js
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const M = require('../site/matching.js');

let pass = 0, fail = 0;
function check(name, cond, info) {
  if (cond) pass++; else fail++;
  if (!cond || process.env.VERBOSE) console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  ' + JSON.stringify(info === undefined ? '' : info).slice(0, 400)));
}
const eq = (name, got, want) => check(name, JSON.stringify(got) === JSON.stringify(want), { got, want });
const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);

const NAMES = ['MATCHING_VERSION', 'KLEROS_USE_CASES', 'LOCAL_KEYWORDS', 'INTEREST_TO_USE_CASE', 'ROLE_OPTIONS', 'TEAM_SIZES', 'POSITION_WEIGHT',
  'SENIORITY_WEIGHT', 'LEVELS', 'ROLE_NOUN', 'ROLE_TIP', 'ROLE_TIP_DEFAULT', 'matchLead', 'useCaseById', 'emailProblem', 'emailSuggest', 'normEmail',
  'xHandle', 'linkedinSlug', 'linkedinUrl', 'companyProblem', 'FREE_EMAIL_DOMAINS', 'workDomain', 'nameKey', 'identityKeys', 'MERCH_STEPS', 'merchTier'];
const missing = NAMES.filter(n => !has(M, n));
check('module.exports has every shared name', !missing.length, missing);
if (missing.length) { console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(1); }

/* ---------------------------------------------------------------- tables */

check('MATCHING_VERSION is a non-empty string', typeof M.MATCHING_VERSION === 'string' && M.MATCHING_VERSION.length > 0, M.MATCHING_VERSION);
eq('ROLE_OPTIONS in form order', M.ROLE_OPTIONS, ['Founder / Co-founder', 'Executive (C-Level, VP, Head)', 'Engineer / Developer', 'Product Manager',
  'Business Development / Partnerships', 'Marketing / Community', 'Designer', 'Researcher / Academic', 'Legal / Compliance', 'Investor / VC',
  'Government / Public Sector', 'Other']);
eq('TEAM_SIZES', M.TEAM_SIZES, ['Just Me', '2–10', '11+']);
M.ROLE_OPTIONS.concat(['Student']).forEach(r => {
  check('role ' + r + ': weight, noun, tip', typeof M.POSITION_WEIGHT[r] === 'number' && has(M.ROLE_NOUN, r) && has(M.ROLE_TIP, r), [M.POSITION_WEIGHT[r], M.ROLE_NOUN[r], M.ROLE_TIP[r]]);
});
check('ROLE_TIP_DEFAULT set', !!M.ROLE_TIP_DEFAULT && (typeof M.ROLE_TIP_DEFAULT === 'object' || typeof M.ROLE_TIP_DEFAULT === 'string'), M.ROLE_TIP_DEFAULT);
eq('POSITION_WEIGHT values', ['Founder / Co-founder', 'Executive (C-Level, VP, Head)', 'Business Development / Partnerships', 'Product Manager', 'Engineer / Developer',
  'Legal / Compliance', 'Investor / VC', 'Government / Public Sector', 'Researcher / Academic', 'Marketing / Community', 'Designer', 'Other', 'Student'].map(r => M.POSITION_WEIGHT[r]),
  [3, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 0]);
check('legacy role weight kept', M.POSITION_WEIGHT['Founder / C-level'] === 3, M.POSITION_WEIGHT['Founder / C-level']);
eq('MERCH_STEPS', M.MERCH_STEPS, ['checkin', 'telegram', 'x', 'linkedin', 'quiz', 'connect']);

const ids = M.KLEROS_USE_CASES.map(u => u.id);
check('use case ids unique', new Set(ids).size === ids.length, ids);
M.KLEROS_USE_CASES.forEach(u => {
  check(u.id + ': label, short, product, owner, linkText', ['label', 'short', 'product', 'owner', 'linkText'].every(k => typeof u[k] === 'string' && u[k]), u.id);
  if (u.focus) {
    const c = u.card || {};
    check(u.id + ': focus card fields', ['label', 'title', 'sub', 'icon'].every(k => typeof c[k] === 'string' && c[k]), c);
    check(u.id + ': card label is an interest that maps back to it', M.INTEREST_TO_USE_CASE[c.label] === u.id, [c.label, M.INTEREST_TO_USE_CASE[c.label]]);
  }
});
check('at least one focus pipeline with a card', M.KLEROS_USE_CASES.some(u => u.focus && u.card), 0);
const show = M.KLEROS_USE_CASES.filter(u => u.showcase).map(u => u.id);
check('showcase ids exist (ai, prediction, enterprise)', ['ai', 'prediction', 'enterprise'].every(id => show.indexOf(id) >= 0 && M.useCaseById(id)), show);
Object.keys(M.INTEREST_TO_USE_CASE).forEach(k => check('interest ' + k + ' maps to a use case', !!M.useCaseById(M.INTEREST_TO_USE_CASE[k]), M.INTEREST_TO_USE_CASE[k]));
Object.keys(M.LOCAL_KEYWORDS).forEach(id => {
  const u = M.useCaseById(id);
  check('LOCAL_KEYWORDS.' + id + ' merged into its use case', !!u && M.LOCAL_KEYWORDS[id].every(k => u.keywords.indexOf(k) >= 0), id);
});
const community = M.useCaseById('community');
check('community track: no token or earning wording', community && !/\bPNK\b|\bearn/i.test(community.product + ' ' + (community.pitch || '') + ' ' + (community.link || '')), community && community.product);
const allText = JSON.stringify(M.KLEROS_USE_CASES.map(u => [u.product, u.pitch, u.tagline, u.linkText, u.link, u.card]));
check('no token or earning wording in use cases', !/\bPNK\b|\bearn(ing|s)?\b|earn-become/i.test(allText), (allText.match(/.{30}(PNK|earn).{30}/i) || [''])[0]);

/* ---------------------------------------------------------- rule helpers */

const cases = (fn, list) => list.forEach(([arg, want]) => eq(fn + '(' + JSON.stringify(arg) + ')', M[fn].apply(null, [].concat(arg)), want));
cases('emailProblem', [['test.visitor@example.org', ''], [' Test.Visitor@Example.org ', ''], ['test.visitor', 'format'], ['test.visitor@', 'format'],
  ['test.visitor@gmail', 'format'], ['test visitor@example.org', 'format'], ['test.visitor@gmail.con', 'tld'], ['test.visitor@yahoo.cmo', 'tld'],
  ['test.visitor@outlook.comm', 'tld'], ['test.visitor@company.test', 'domain'], ['test.visitor@company.example', 'domain'],
  ['test.visitor@box.local', 'domain'], ['test.visitor@corp.internal', 'domain']]);
cases('emailSuggest', [['test.visitor@gmail.con', 'test.visitor@gmail.com'], ['test.visitor@gmial.com', 'test.visitor@gmail.com'],
  ['test.visitor@hotmial.com', 'test.visitor@hotmail.com'], ['test.visitor@outlok.com', 'test.visitor@outlook.com'], ['test.visitor@gmail.com', ''],
  ['test.visitor@example.org', ''], ['test.visitor@acme.example.com', '']]);
cases('normEmail', [['Test.Visitor+devcon@GoogleMail.com', 'testvisitor@gmail.com'], ['t.e.s.t.visitor@gmail.com', 'testvisitor@gmail.com'],
  ['test.visitor+booth@example.com', 'test.visitor@example.com'], ['Test.Visitor@Example.com', 'test.visitor@example.com'],
  ['test.visitor@gmail.con', 'testvisitor@gmail.com'], ['nonsense', '']]);
cases('xHandle', [['@kleros_io', 'kleros_io'], ['kleros_io', 'kleros_io'], ['https://x.com/kleros_io/status/123', 'kleros_io'], ['twitter.com/Tst_Visitor', 'Tst_Visitor'],
  ['', ''], ['this_handle_is_too_long', null], ['bad-handle!', null]]);
cases('linkedinSlug', [['https://www.linkedin.com/in/tst-visitor-123/?utm_source=x', 'tst-visitor-123'], ['linkedin.com/in/tst-visitor', 'tst-visitor'], ['tst-visitor', 'tst-visitor'],
  ['', ''], ['https://www.linkedin.com/company/kleros/', null], ['ab', null]]);
check('linkedinUrl builds a profile URL', /^https:\/\/(www\.)?linkedin\.com\/in\/tst-visitor\/?$/.test(M.linkedinUrl('tst-visitor')), M.linkedinUrl('tst-visitor'));
eq('linkedinSlug(linkedinUrl(x)) round-trips', M.linkedinSlug(M.linkedinUrl('tst-visitor')), 'tst-visitor');
cases('companyProblem', [['Gnosis', ''], ['Acme Labs', ''], ['ab', 'short'], ['x', 'short'], ['Independent', 'placeholder'], ['freelance', 'placeholder'],
  ['Self-employed', 'placeholder'], ['None', 'placeholder'], ['student', 'placeholder']]);
check('companyProblem("N/A") is a problem', M.companyProblem('N/A') !== '', M.companyProblem('N/A'));
['gmail.com', 'googlemail.com', 'outlook.com', 'proton.me', 'icloud.com'].forEach(d => check('free domain ' + d, M.FREE_EMAIL_DOMAINS.indexOf(d) >= 0, d));
cases('workDomain', [[['test.visitor@acme.example.com', ''], 'acme.example.com'], [['test.visitor@gmail.com', 'https://www.acme.example.com/team'], 'acme.example.com'],
  [['test.visitor@gmail.com', 'linkedin.com/in/tst-visitor'], ''], [['test.visitor@gmail.com', 'https://github.com/tst-visitor'], ''], [['test.visitor@gmail.com', ''], '']]);
cases('nameKey', [[['Zoë Exämple', 'Acme Labs'], 'zoeexample|acmelabs'], [['Ana Maria', 'Independent'], ''], [['Madonna', 'Acme'], ''], [['Al B', 'Acme'], '']]);
const keys = M.identityKeys({ email: 'Test.Visitor+x@gmail.com', x: '@Tst_Visitor', linkedin: 'https://linkedin.com/in/Tst-Visitor', name: 'Test Visitor', company: 'Acme Labs' });
['e:testvisitor@gmail.com', 'x:tst_visitor', 'l:tst-visitor', 'n:testvisitor|acmelabs'].forEach(k => check('identityKeys has ' + k, keys.indexOf(k) >= 0, keys));
const sk = M.identityKeys({ email: 'test.visitor@example.org', name: 'Test Visitor', student: true, university: 'Example University', company: '' });
check('identityKeys: students keyed by university', sk.indexOf('n:testvisitor|exampleuniversity') >= 0, sk);
eq('identityKeys leaves empty ones out', M.identityKeys({ email: '', x: '', linkedin: '', name: 'Solo', company: '' }), []);

const T3 = [{ needs: ['checkin'] }, { needs: ['checkin', 'telegram', 'x', 'linkedin'] }, { needs: ['checkin', 'telegram', 'x', 'linkedin', 'quiz'] }];
eq('merchTier: nothing', M.merchTier({}, T3), 0);
eq('merchTier: checked in', M.merchTier({ checkin: true }, T3), 1);
eq('merchTier: socials', M.merchTier({ checkin: true, telegram: true, x: true, linkedin: true }, T3), 2);
eq('merchTier: everything', M.merchTier({ checkin: true, telegram: true, x: true, linkedin: true, quiz: true }, T3), 3);
eq('merchTier: quiz without socials', M.merchTier({ checkin: true, quiz: true }, T3), 1);
eq('merchTier: claimed elsewhere', M.merchTier({ checkin: false, telegram: true, x: true, linkedin: true, quiz: true }, T3), 0);

/* --------------------------------------------------------------- scoring */

const base = { company: 'Acme Labs', position: 'Engineer / Developer', teamSize: '2–10', interests: [], building: '' };
const lead = o => M.matchLead(Object.assign({}, base, o));
const solo = lead({ position: 'Founder / Co-founder', teamSize: 'Just Me' }), team = lead({ position: 'Founder / Co-founder', teamSize: '2–10' });
check('founder scores 3 only with a team', team.level === 'Decision-maker' && solo.level !== 'Decision-maker', [solo.level, team.level]);
check('legacy founder without seniority', lead({ position: 'Founder / C-level', teamSize: '11+' }).level === 'Decision-maker', 0);
check('legacy seniority still used', lead({ position: 'Engineer / Developer', seniority: 'Founder / C-suite', teamSize: '' }).level === 'Decision-maker', 0);
const strong = { company: 'Agent payments marketplace', position: 'Executive (C-Level, VP, Head)', teamSize: '11+', email: 'ceo@acme.example.com',
  interests: ['Disputes for AI Agents'], focus: 'Disputes for AI Agents', building: 'An agent marketplace where AI agents hire other agents, paid with x402 and held until delivery.', wantsCall: false };
const st = M.matchLead(Object.assign({}, strong, { student: true }));
check('student: fit capped at 30, Community, Nurture, owner Community', st.fitScore <= 30 && st.level === 'Community' && st.priority === 'Nurture' && st.owner === 'Community' && st.student === true,
  [st.fitScore, st.level, st.priority, st.owner]);
check('student who asked for a call: Warm', M.matchLead(Object.assign({}, strong, { student: true, wantsCall: true })).priority === 'Warm', 0);
check('student next step', st.nextStep === 'Invite to juror onboarding and community calls', st.nextStep);
check('position Student counts as student', M.matchLead(Object.assign({}, strong, { position: 'Student' })).fitScore <= 30, 0);
const mid = { company: 'Acme Labs', position: 'Designer', teamSize: '2–10', interests: [], building: '' };
const free = M.matchLead(Object.assign({ email: 'test.visitor@gmail.com' }, mid)), work = M.matchLead(Object.assign({ email: 'test.visitor@acme.example.com' }, mid));
check('work domain adds 15', work.fitScore - free.fitScore === 15 && work.workDomain === 'acme.example.com' && free.workDomain === '', [free.fitScore, work.fitScore, work.workDomain]);
check('work domain in the reasons', /work domain acme\.example\.com/.test(work.reasons), work.reasons);
const longer = M.matchLead(Object.assign({}, mid, { email: 'test.visitor@gmail.com', building: 'We are building a thing that is long enough to count here.' }));
check('detailed answer adds 5', longer.fitScore - free.fitScore >= 5 && /detailed answer/.test(longer.reasons), [free.fitScore, longer.fitScore, longer.reasons]);
const focusLead = M.matchLead({ company: 'Acme', position: 'Engineer / Developer', teamSize: '2–10', interests: ['Disputes for AI Agents', 'Becoming a Juror'], focus: 'Disputes for AI Agents' });
check('focus pick wins over other picks', focusLead.primaryId === 'ai', focusLead.primaryId);
const legacy = M.matchLead({ company: 'Olas', position: 'Founder / C-level', seniority: 'Founder / C-suite', interests: 'Disputes for AI Agents, Prediction Market Resolution',
  otherInterest: 'x', klerosUse: 'agent disputes', building: 'agents' });
check('legacy row still matches', legacy.primaryId === 'ai' && typeof legacy.fitScore === 'number', legacy.primaryId);
check('matchLead returns version, workDomain, student', legacy.version === M.MATCHING_VERSION && 'workDomain' in legacy && legacy.student === false, [legacy.version, legacy.student]);
check('fitScore within 0-100', [st, free, work, legacy, M.matchLead(strong)].every(m => m.fitScore >= 0 && m.fitScore <= 100), 0);
const hot = M.matchLead(Object.assign({}, strong, { wantsCall: true }));
check('focus pipeline + asked for a call: Hot', hot.priority === 'Hot', hot.priority);

/* -------------------------------------------------------- generated copies */

[['config.js', 'Config.gs'], ['matching.js', 'Matching.gs'], ['docs-packs.js', 'DocPacks.gs']].forEach(([site, gs]) => {
  const p = path.join(ROOT, 'apps-script', gs);
  if (!fs.existsSync(p)) return check('apps-script/' + gs + ' exists (bash scripts/apps-script-bundle.sh)', false, gs);
  const lines = fs.readFileSync(p, 'utf8').split('\n');
  check(gs + ': GENERATED header', lines[0] === '// GENERATED from site/' + site + ' by scripts/apps-script-bundle.sh. Do not edit; edit site/' + site + ' and rerun.', lines[0]);
  check(gs + ' matches site/' + site + ' (rerun bash scripts/apps-script-bundle.sh)', lines.slice(1).join('\n') === fs.readFileSync(path.join(ROOT, 'site', site), 'utf8'), gs);
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
