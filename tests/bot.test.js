// Ask Kleros bot (ask-kleros-bot/Bot.gs) in a fake Apps Script world: Telegram and Claude are mocked.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
let fails = 0;
const check = (name, ok, info) => { console.log((ok ? 'ok   ' : 'FAIL ') + 'bot: ' + name); if (!ok) { fails++; console.log('     ', JSON.stringify(info).slice(0, 600)); } };

function world(opts) {
  opts = opts || {};
  const props = Object.assign({ TELEGRAM_BOT_TOKEN: 'T', WEBHOOK_SECRET: 'sec', ADMINS: 'weiwei_ooi' }, opts.props || {});
  const cache = {}, sent = [], claudeCalls = [];
  const sheets = {};
  const sheet = name => {
    const rows = [];
    const sh = {
      rows, getName: () => name, getLastRow: () => rows.length,
      appendRow: r => rows.push(r.slice()),
      getRange: (r, c, nr, nc) => ({
        getValues: () => Array.from({ length: nr || 1 }, (_, i) => Array.from({ length: nc || 1 }, (_, j) => ((rows[r - 1 + i] || [])[c - 1 + j]) ?? '')),
        setValue: v => { rows[r - 1] = rows[r - 1] || []; rows[r - 1][c - 1] = v; },
        setFontWeight() { return this; }, setBackground() { return this; }
      }),
      setFrozenRows() {}
    };
    return sh;
  };
  const ss = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = sheet(n)), getSheets: () => Object.values(sheets), deleteSheet() {} };
  const ctx = {
    console: { log() {}, error: (...a) => ctx.__errors.push(a.join(' ')) }, __errors: [],
    JSON, Math, Date, String, Number, Object, Array,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    SpreadsheetApp: { getActiveSpreadsheet: () => ss },
    Utilities: { formatDate: () => '18 Dec', getUuid: () => 'abc-def' },
    ContentService: { createTextOutput: s => ({ s }) },
    ScriptApp: { getService: () => ({ getUrl: () => 'https://script.google.com/x/exec' }) },
    Logger: { log() {} },
    UrlFetchApp: {
      fetch(url, o) {
        const body = JSON.parse(o.payload || '{}');
        if (url.indexOf('api.anthropic.com') >= 0) {
          claudeCalls.push(body);
          const reply = opts.claude ? opts.claude(body) : null;
          return { getResponseCode: () => reply ? 200 : 500, getContentText: () => JSON.stringify(reply ? { content: [{ type: 'text', text: JSON.stringify(reply) }] } : { error: 'x' }) };
        }
        const method = url.split('/').pop();
        sent.push({ method, body });
        return { getResponseCode: () => 200, getContentText: () => '{"ok":true,"result":{}}' };
      }
    }
  };
  vm.createContext(ctx);
  const src = [fs.readFileSync(path.join(ROOT, 'site/docs-packs.js'), 'utf8'), fs.readFileSync(path.join(ROOT, 'ask-kleros-bot/Bot.gs'), 'utf8')].join('\n;\n');
  vm.runInContext(src, ctx);
  vm.runInContext('setup()', ctx);
  let upd = 1;
  const post = u => ctx.doPost({ parameter: { s: 'sec' }, postData: { contents: JSON.stringify(Object.assign({ update_id: upd++ }, u)) } });
  const user = { id: 42, username: 'vis', first_name: 'Ana', is_bot: false };
  return {
    ctx, props, sent, claudeCalls, sheets,
    say: (text, from) => post({ message: { from: from || user, chat: { id: (from || user).id, type: 'private' }, text } }),
    tap: (data, from) => post({ callback_query: { id: 'q' + upd, from: from || user, data, message: { chat: { id: (from || user).id, type: 'private' } } } }),
    group: (text, from) => post({ message: { from, chat: { id: -500, type: 'group' }, text } }),
    msgs: () => sent.filter(s => s.method === 'sendMessage').map(s => s.body),
    last: () => sent.filter(s => s.method === 'sendMessage').slice(-1)[0].body,
    people: () => sheets.People.rows, requests: () => (sheets.Requests || { rows: [] }).rows
  };
}
const H = ['Telegram ID', 'Telegram', 'Name', 'First seen', 'Last seen', 'Source', 'Questions', 'Packs seen', 'Topics', 'Building', 'Score', 'Flagged to team', 'Contact request', 'Opted out', 'Team notes'];
const col = h => H.indexOf(h);
const btns = m => ((m.reply_markup || {}).inline_keyboard || []).flat().map(b => b.text + '|' + (b.callback_data || b.url));

// 1. Start, welcome questions, a pack, next questions
let w = world();
{ const before = w.sent.length; const r = w.ctx.doPost({ parameter: { s: 'nope' }, postData: { contents: JSON.stringify({ update_id: 999, message: { chat: { id: 1, type: 'private' }, from: { id: 1, first_name: 'X' }, text: 'hi' } }) } }); check('wrong secret ignored, no output (no redirect)', r === undefined && w.sent.length === before, 0); }
w.say('/start');
let m = w.msgs()[0];
check('welcome with 4 questions + more', /Kleros assistant/.test(m.text) && btns(m).length === 5 && btns(m).some(b => /p:agent-disputes/.test(b)), btns(m));
check('a People row for the visitor', w.people().length === 2 && w.people()[1][col('Telegram')] === '@vis', w.people());
w.tap('p:market-resolution');
let ms = w.msgs();
check('pack sent with link buttons', /Who decides when a market/.test(ms[1].text) && btns(ms[1]).some(b => /reality\/integration/.test(b)), ms[1]);
check('next questions + talk to team', /go further/.test(ms[2].text) && btns(ms[2]).some(b => /team$/.test(b)) && btns(ms[2]).some(b => /p:arbitrable-app/.test(b)), btns(ms[2]));
check('topic counted', w.people()[1][col('Packs seen')] === 1 && /Kleros oracle/.test(w.people()[1][col('Topics')]), w.people()[1]);

// 2. Scanned doc QR
w = world();
w.say('/start doc-agent-skills');
ms = w.msgs();
check('doc QR: greeting then the pack', /scanned/.test(ms[0].text) && /add Kleros to my AI agent/.test(ms[1].text) && /SKILL\.md/.test(ms[1].text), ms.map(x => x.text));
check('source recorded', w.people()[1][col('Source')] === 'docs page', w.people()[1]);

// 3. Free text without AI: keyword match
w = world();
w.say('how do I use kleros as an oracle for my prediction market?');
ms = w.msgs();
check('no AI: keyword match to the oracle pack', ms.some(x => /Who decides when a market/.test(x.text)), ms.map(x => x.text));
w.say('what is the weather in Cannes');
check('no AI, no match: menu + team', btns(w.last()).some(b => /team$/.test(b)), w.last());

// 4. With AI: answer, links, suggestions as buttons, suggestion tap asks again
w = world({ props: { ANTHROPIC_API_KEY: 'k' }, claude: b => ({ reply: 'Kleros Escrow holds the payment until delivery.', packs: ['agent-payments'], suggest: ['Is there an x402 demo?', 'Who are the jurors?'], offer_team: true, builder: true, building: 'agent marketplace', interest: 2 }) });
w.say('my agents pay each other, what if one doesnt deliver?');
m = w.last();
check('AI reply with pack links, suggestions, team button', /Escrow holds/.test(m.text) && btns(m).some(b => /kleros\.io\/products\/escrow/.test(b)) && btns(m).some(b => /s:0$/.test(b)) && btns(m).some(b => /team$/.test(b)), btns(m));
check('Claude gets the packs and the rules', /<pack id="agent-payments">/.test(w.claudeCalls[0].system) && /betting words/.test(w.claudeCalls[0].system) && w.claudeCalls[0].model === 'claude-haiku-5-5', 0);
w.tap('s:0');
check('suggestion tap asks it, with history', w.claudeCalls.length === 2 && w.claudeCalls[1].messages.length === 3 && w.claudeCalls[1].messages[2].content === 'Is there an x402 demo?', w.claudeCalls[1] && w.claudeCalls[1].messages);
check('builder signals scored and saved', w.people()[1][col('Building')] === 'agent marketplace' && w.people()[1][col('Score')] >= 6, w.people()[1]);
check('no team chat yet: flag logged, nothing sent to a group', !w.msgs().some(x => x.chat_id === -500), 0);

// 5. Team chat registration and engaged flag
w = world({ props: { ANTHROPIC_API_KEY: 'k' }, claude: () => ({ reply: 'Sure.', packs: ['agent-disputes'], suggest: [], offer_team: false, builder: true, building: 'escrow for agents', interest: 3 }) });
w.group('/teamhere', { id: 9, username: 'mallory' });
check('/teamhere: non-admin refused', !w.props.TEAM_CHAT_ID, w.props);
w.group('/teamhere', { id: 7, username: 'WeiWei_Ooi' });
check('/teamhere: admin sets the team chat', w.props.TEAM_CHAT_ID === '-500', w.props);
w.say('how do agent disputes work?');
w.say('and appeals?');
const flags = w.msgs().filter(x => x.chat_id === '-500' && /Engaged visitor/.test(x.text));
check('engaged visitor flagged once, with handle', flags.length === 1 && /@vis/.test(flags[0].text) && /t\.me\/vis/.test(flags[0].text), w.msgs().filter(x => x.chat_id === '-500'));

// 6. Talk to the team: serious → team; explorer → docs
w = world();
w.group('/teamhere', { id: 7, username: 'weiwei_ooi' });
w.say('/team');
w.say('short');
check('building too short: asks for more', /say a bit more/.test(w.last().text), w.last());
w.say('A sports prediction market on Base that needs dispute resolution');
w.say('seer.example.org');
w.tap('r:Founder');
w.tap('t:Now');
const req = w.requests()[1];
check('serious request: logged To the team', req && req[8] === 'To the team' && req[5] === 'seer.example.org', w.requests());
check('team alerted with the details', w.msgs().some(x => x.chat_id === '-500' && /Contact request/.test(x.text) && /Founder/.test(x.text) && /t\.me\/vis/.test(x.text)), 0);
check('visitor told someone will message', /passed this to the Kleros team/.test(w.msgs().filter(x => x.chat_id === 42).slice(-1)[0].text), 0);
w.say('/team');
check('second /team: already in touch', /already in touch/.test(w.last().text), w.last());
const ex = { id: 55, username: 'stud', first_name: 'Sam', is_bot: false };
w.say('/team', ex); w.say('I am learning about oracles for my thesis', ex); w.tap('skip', ex); w.tap('r:Other', ex); w.tap('t:Just exploring', ex);
check('explorer: docs first, not sent to team', w.requests()[2][8] === 'Docs first' && !w.msgs().some(x => x.chat_id === '-500' && /@stud/.test(x.text)) && /community chat/.test(w.last().text), w.requests());

// 7. Duplicate delivery handled once; /stop; formula-looking text stored as text
w = world();
const u = { update_id: 99, message: { from: { id: 3, username: 'x', is_bot: false }, chat: { id: 3, type: 'private' }, text: '/start' } };
w.ctx.doPost({ parameter: { s: 'sec' }, postData: { contents: JSON.stringify(u) } });
w.ctx.doPost({ parameter: { s: 'sec' }, postData: { contents: JSON.stringify(u) } });
check('duplicate update answered once', w.msgs().length === 1, w.msgs().length);
w.say('/stop', { id: 3, username: 'x', is_bot: false });
check('/stop recorded', w.people()[1][col('Opted out')] === 'Yes', w.people()[1]);
w.say('=IMPORTXML("http://x")');
check('formula text stored safely', w.sheets.Conversations.rows.some(r => r[4] === "'=IMPORTXML(\"http://x\")"), w.sheets.Conversations.rows);
check('no errors logged', w.ctx.__errors.length === 0, w.ctx.__errors);

if (fails) { console.log(fails + ' bot test(s) failed.'); process.exit(1); }
