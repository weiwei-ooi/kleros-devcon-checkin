// site/config.js: the schema the pages, the backend and the posters read (documented in site/config.js and README "New Devcon year"), the merch ladder rules,
// links and wording the booth rules allow, and the one-line forms qr/make_qr.py and tests/demo.sh read.
//   node tests/config.test.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'site/config.js'), 'utf8');

let pass = 0, fail = 0;
function check(name, cond, info) {
  if (cond) pass++; else fail++;
  if (!cond || process.env.VERBOSE) console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : '  ' + JSON.stringify(info === undefined ? '' : info).slice(0, 400)));
}
const str = v => typeof v === 'string' && v.trim().length > 0;

// No window or document: Apps Script loads this file too. matching.js must load next to it without clashes.
const ctx = {};
vm.createContext(ctx);
let C = null;
try {
  vm.runInContext(SRC, ctx, { filename: 'config.js' });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'site/matching.js'), 'utf8'), ctx, { filename: 'matching.js' });
  C = ctx.KLEROS_BOOTH_CONFIG;
} catch (e) { check('config.js + matching.js load without window/document', false, String(e)); }
if (!C) { console.log('\n' + pass + ' passed, ' + (fail || 1) + ' failed'); process.exit(1); }
check('KLEROS_BOOTH_CONFIG is a plain global', typeof C === 'object', typeof C);
check('no window or document reference', !/\b(window|document)\s*\./.test(SRC.replace(/\/\/.*$/gm, '')), 0);

/* ------------------------------------------------------------------ keys */

check('endpoint is a string', typeof C.endpoint === 'string', C.endpoint);
check('phase is open, closed or upcoming', ['open', 'closed', 'upcoming'].indexOf(C.phase) >= 0, C.phase);
['edition', 'city', 'timeZone', 'venue', 'siteUrl', 'slogan'].forEach(k => check(k + ' set', str(C[k]), C[k]));
check('dates: ISO start/end and a label', C.dates && /^\d{4}-\d\d-\d\d$/.test(C.dates.start) && /^\d{4}-\d\d-\d\d$/.test(C.dates.end) && C.dates.start <= C.dates.end && str(C.dates.label), C.dates);
check('timeZone is a real zone', (() => { try { new Intl.DateTimeFormat('en', { timeZone: C.timeZone }); return true; } catch (e) { return false; } })(), C.timeZone);
check('siteUrl https', /^https:\/\/[^/]+$/.test(C.siteUrl), C.siteUrl);
check('tagline: keywords', Array.isArray(C.tagline) && C.tagline.length >= 1 && C.tagline.every(str), C.tagline);
check('hero lede', C.hero && str(C.hero.lede) && str(C.hero.ledeEm), C.hero);
check('meta title and description', C.meta && str(C.meta.title) && str(C.meta.description), C.meta);
['closed', 'upcoming'].forEach(p => check(p + ' copy', C[p] && ['kicker', 'title', 'text', 'socialsTitle'].every(k => str(C[p][k])), C[p]));
check('derived event = edition + city', C.event === C.edition + ' ' + C.city, C.event);
check('derived Ghost label', C.blog && C.blog.label === C.edition + ' booth' && str(C.blog.url), C.blog);
check('privacyContact mirrors privacy.contact', C.privacyContact === (C.privacy && C.privacy.contact), C.privacyContact);
check('event, privacyContact and session are not literals', !/^\s*(event|privacyContact|session)\s*:/m.test(SRC), (SRC.match(/^\s*(event|privacyContact|session)\s*:.*$/m) || [''])[0]);
check('privacy: contact, deleteBy, notice pairs', C.privacy && /@/.test(C.privacy.contact) && str(C.privacy.deleteBy) && Array.isArray(C.privacy.notice) && C.privacy.notice.length >= 3 &&
  C.privacy.notice.every(n => Array.isArray(n) && n.length === 2 && str(n[0]) && str(n[1])), C.privacy);
check('deleteBy is after the event', !isNaN(Date.parse(C.privacy.deleteBy)) && new Date(C.privacy.deleteBy) > new Date(C.dates.end), C.privacy.deleteBy);
check('telegram bot and group', C.telegram && /^[A-Za-z0-9_]{5,}$/.test(C.telegram.bot) && /^https:\/\/t\.me\/[A-Za-z0-9_]+$/.test(C.telegram.group), C.telegram);
check('hubs', C.hubs && typeof C.hubs.show === 'boolean' && Array.isArray(C.hubs.list) && C.hubs.list.every(h => str(h.name) && str(h.about)) && str(C.hubs.title), C.hubs);
check('staff is a list of names', Array.isArray(C.staff) && C.staff.every(str), C.staff);
check('kiosk.resetSeconds', C.kiosk && typeof C.kiosk.resetSeconds === 'number' && C.kiosk.resetSeconds > 0, C.kiosk);

/* --------------------------------------------------- placeholders in copy */

const ALLOWED = ['{edition}', '{city}', '{dates}', '{deleteBy}', '{contact}'];
const strings = [];
(function walk(v) { if (typeof v === 'string') strings.push(v); else if (v && typeof v === 'object') Object.keys(v).forEach(k => walk(v[k])); })(C);
const bad = [].concat(...strings.map(s => s.match(/\{[A-Za-z]+\}/g) || [])).filter(p => ALLOWED.indexOf(p) < 0);
check('only known {placeholders} in copy', !bad.length, bad);

/* ------------------------------------------------------- socials and Luma */

const DECISIONS = {
  luma: 'https://luma.com/calendar/cal-wT4PGR4VDsPj37o',
  socials: ['https://x.com/kleros_io', 'https://www.linkedin.com/company/kleros/', 'https://t.me/kleros', 'https://discord.gg/MhXQGCyHd9',
    'https://www.youtube.com/@kleros_io', 'https://www.instagram.com/kleros_io/', 'https://www.tiktok.com/@kleros_io', 'https://github.com/kleros',
    'https://blog.kleros.io', 'https://kleros.io'],
};
check('Luma card', C.luma && C.luma.url === DECISIONS.luma && C.luma.label === 'Follow us on Luma for future events' && str(C.luma.name), C.luma);
const urls = (C.socials || []).map(s => s.url);
DECISIONS.socials.forEach(u => check('social ' + u, urls.indexOf(u) >= 0, urls));
check('socials: id, label, url each; ids unique', (C.socials || []).every(s => /^[a-z]+$/.test(s.id) && str(s.label) && str(s.url)) && new Set((C.socials || []).map(s => s.id)).size === (C.socials || []).length, C.socials);
['telegram', 'x', 'blog'].forEach(id => check('social id ' + id + ' (the ticket links use it)', (C.socials || []).some(s => s.id === id), id));
const byId = id => ((C.socials || []).find(s => s.id === id) || {}).url;
check('follow.x equals the X social', C.follow && C.follow.x === byId('x'), [C.follow && C.follow.x, byId('x')]);
check('follow.linkedin equals the LinkedIn social', C.follow && C.follow.linkedin === byId('linkedin'), [C.follow && C.follow.linkedin, byId('linkedin')]);
check('telegram.group equals the Telegram social', C.telegram.group === byId('telegram'), [C.telegram.group, byId('telegram')]);
check('blog.url equals the Blog social', C.blog.url === byId('blog'), [C.blog.url, byId('blog')]);

// Links only to Kleros properties, the Kleros socials and Luma (and the backend).
const HOSTS = /^(([a-z0-9-]+\.)*kleros\.io|x\.com|(www\.)?linkedin\.com|t\.me|discord\.gg|(www\.)?youtube\.com|(www\.)?instagram\.com|(www\.)?tiktok\.com|github\.com|luma\.com|script\.google\.com)$/;
const links = (SRC.match(/https?:\/\/[^\s'"`)]+/g) || []).map(u => u.replace(/^https?:\/\//, '').split('/')[0].toLowerCase());
const off = links.filter(h => !HOSTS.test(h));
check('every link goes to an allowed host', !off.length, off);

/* ----------------------------------------------------------------- merch */

const M = ctx;
const steps = M.MERCH_STEPS || ['checkin', 'telegram', 'x', 'linkedin', 'quiz', 'connect'];
const merch = C.merch || {};
check('merch.free', merch.free && str(merch.free.reward) && str(merch.free.how) && Array.isArray(merch.free.img), merch.free);
const tiers = merch.tiers || [];
check('at least one tier', tiers.length >= 1, tiers.length);
tiers.forEach((t, i) => {
  const at = 'tier ' + (t && t.name);
  check(at + ': id', /^[a-z]+$/.test(t.id), t.id);
  check(at + ': colour #rrggbb', /^#[0-9a-fA-F]{6}$/.test(t.color), t.color);
  check(at + ': name, how, reward, short, img', str(t.name) && str(t.how) && str(t.reward) && str(t.short) && Array.isArray(t.img) && t.img.length >= 1, t);
  check(at + ': needs are merch steps', Array.isArray(t.needs) && t.needs.length >= 1 && t.needs.every(s => steps.indexOf(s) >= 0), t.needs);
  if (i) check(at + ': needs everything the tier below needs', tiers[i - 1].needs.every(s => t.needs.indexOf(s) >= 0) && t.needs.length > tiers[i - 1].needs.length, [tiers[i - 1].needs, t.needs]);
});
check('tier ids and names unique', new Set(tiers.map(t => t.id)).size === tiers.length && new Set(tiers.map(t => t.name)).size === tiers.length, tiers.map(t => t.id));
check('the first tier is check-in', tiers[0] && tiers[0].needs.indexOf('checkin') >= 0, tiers[0] && tiers[0].needs);
check('merchTier works on this ladder', typeof M.merchTier !== 'function' || M.merchTier({ checkin: true, telegram: true, x: true, linkedin: true, quiz: true, connect: true }, tiers) === tiers.length, 0);
const imgs = [].concat(merch.free ? merch.free.img : [], ...tiers.map(t => t.img || []));
imgs.forEach(p => check('picture exists: ' + p, fs.existsSync(path.join(ROOT, 'site', p)), p));
check('no left-over charm/tee pictures', !/charm\.jpg|tee\.jpg/.test(SRC), 0);

/* ------------------------------------------------------------- wording */

const text = strings.join('\n');
[[/\bPNK\b/, 'PNK'], [/\bearn(s|ing|ed)?\b/i, 'earning'], [/\bstak(e|es|ing)\b/i, 'staking'], [/\bairdrop/i, 'airdrop'], [/\btoken\s+(sale|price|purchase|launch)/i, 'token sale'],
 [/\b(buy|trade)\b/i, 'buy or trade'], [/\b(binance|coinbase|kraken|okx|bybit|wazirx|coindcx|coinswitch|mudrex)\b/i, 'exchange name'],
 [/not\s+(affiliated|endorsed)|endorsed by/i, 'endorsement wording'], [/\boptional\b/i, '"optional" label']]
  .forEach(([re, what]) => check('no ' + what + ' in the copy', !re.test(text), (text.match(new RegExp('.{0,30}' + re.source + '.{0,30}', re.flags)) || [''])[0]));

/* ------------------------------------- lines read by make_qr.py and demo.sh */

const LINES = {
  endpoint: /^ {2}endpoint: '[^']*',/m, phase: /^ {2}phase: '(open|closed|upcoming)',/m, edition: /^ {2}edition: '(?:[^'\\]|\\.)*',/m,
  city: /^ {2}city: '(?:[^'\\]|\\.)*',/m, slogan: /^ {2}slogan: '(?:[^'\\]|\\.)*',/m, tagline: /^ {2}tagline: \[\s*'(?:[^'\\]|\\.)*'(\s*,\s*'(?:[^'\\]|\\.)*')*\s*\],/m,
};
Object.keys(LINES).forEach(k => check('one-line form: ' + k, LINES[k].test(SRC), k));
check('blog url line for demo.sh', /blog: \{ url: '[^']*'/.test(SRC), 0);

// The poster script reads the same values (it never imports qrcode/PIL for this).
// Run it only when it knows --print-config: an older make_qr.py would draw every poster instead.
const QR = path.join(ROOT, 'qr/make_qr.py');
const knows = fs.existsSync(QR) && fs.readFileSync(QR, 'utf8').indexOf('--print-config') >= 0;
const py = knows ? cp.spawnSync('python3', [QR, '--print-config'], { encoding: 'utf8', timeout: 30000 }) : { error: 'no --print-config' };
if (!knows) check('make_qr.py supports --print-config', false, 'qr/make_qr.py');
else if (py.error) console.log('skip make_qr.py --print-config: python3 not found');
else {
  let got = null;
  try { got = JSON.parse(py.stdout); } catch (e) { /* reported below */ }
  check('make_qr.py --print-config runs', py.status === 0 && got, py.stderr || py.stdout);
  if (got) {
    check('posters read edition, city, slogan, tagline from config', got.edition === C.edition && got.city === C.city && got.slogan === C.slogan &&
      JSON.stringify(got.tagline) === JSON.stringify(C.tagline), got);
    const slug = C.event.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    check('posters go to qr/<event slug>/', path.resolve(ROOT, got.out) === path.join(ROOT, 'qr', slug), [got.out, slug]);
  }
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
