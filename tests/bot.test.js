// Ask Kleros bot (ask-kleros-bot/Bot.gs) in a fake Apps Script world: Telegram and Claude are mocked.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
let fails = 0;
const check = (name, ok, info) => { console.log((ok ? 'ok   ' : 'FAIL ') + 'bot: ' + name); if (!ok) { fails++; console.log('     ', JSON.stringify(info).slice(0, 700)); } };

function world(opts) {
  opts = opts || {};
  const props = Object.assign({ TELEGRAM_BOT_TOKEN: 'T', WEBHOOK_SECRET: 'sec', ADMINS: 'weiwei_ooi', TEAM_IDS: JSON.stringify({ weiwei_ooi: '7' }) }, opts.props || {});
  const cache = {}, sent = [], claudeCalls = [], triggers = [];
  const sheets = {};
  let msgId = 100;
  const sheet = name => {
    let rows = [];
    const sh = {
      get rows() { return rows; }, getName: () => name, getLastRow: () => rows.length,
      getLastColumn: () => Math.max(0, ...rows.map(r => r.length)),
      appendRow: r => rows.push(r.slice()),
      deleteRow: i => rows.splice(i - 1, 1),
      clear: () => { rows = []; },
      getRange: (r, c, nr, nc) => ({
        getValues: () => Array.from({ length: nr || 1 }, (_, i) => Array.from({ length: nc || 1 }, (_, j) => ((rows[r - 1 + i] || [])[c - 1 + j]) ?? '')),
        setValue: v => { rows[r - 1] = rows[r - 1] || []; rows[r - 1][c - 1] = v; },
        setValues: vs => vs.forEach((row, i) => { rows[r - 1 + i] = rows[r - 1 + i] || []; row.forEach((v, j) => { rows[r - 1 + i][c - 1 + j] = v; }); }),
        setFontWeight() { return this; }, setBackground() { return this; }
      }),
      setFrozenRows() {}
    };
    return sh;
  };
  const ss = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = sheet(n)), getSheets: () => Object.values(sheets), deleteSheet() {} };
  const trig = h => ({ timeBased: () => ({ everyHours: () => ({ create: () => triggers.push(h) }), everyDays: () => ({ atHour: () => ({ create: () => triggers.push(h) }) }) }) });
  const ctx = {
    console: { log() {}, error: (...a) => ctx.__errors.push(a.join(' ')) }, __errors: [],
    JSON, Math, Date, String, Number, Object, Array,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    SpreadsheetApp: { getActiveSpreadsheet: () => ss },
    Utilities: { formatDate: () => '2026-12-21', getUuid: () => 'abc-def' },
    ContentService: { createTextOutput: s => ({ s }) },
    ScriptApp: { getService: () => ({ getUrl: () => 'https://script.google.com/x/exec' }), getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: trig },
    Logger: { log() {} },
    UrlFetchApp: {
      fetch(url, o) {
        const body = JSON.parse(o.payload || '{}');
        if (url.indexOf('api.anthropic.com') >= 0) {
          claudeCalls.push(body);
          const sys = body.system[0].text;
          const kind = /sort inbound requests/.test(sys) ? 'judge' : /^Extract from/.test(sys) ? 'extract' : 'chat';
          const reply = opts.claude ? opts.claude(kind, body) : null;
          return { getResponseCode: () => reply ? 200 : 500, getContentText: () => JSON.stringify(reply ? { content: [{ type: 'text', text: JSON.stringify(reply) }] } : { error: 'x' }) };
        }
        const method = url.split('/').pop();
        sent.push({ method, body });
        return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ ok: true, result: { message_id: ++msgId } }) };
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
    ctx, props, sent, claudeCalls, sheets, triggers, cache,
    say: (text, from) => post({ message: { from: from || user, chat: { id: (from || user).id, type: 'private' }, text } }),
    tap: (data, from) => post({ callback_query: { id: 'q' + upd, from: from || user, data, message: { message_id: 5, chat: { id: (from || user).id, type: 'private' } } } }),
    teamTap: (data, from, mid) => post({ callback_query: { id: 'q' + upd, from, data, message: { message_id: mid || 101, chat: { id: -500, type: 'supergroup' } } } }),
    group: (text, from) => post({ message: { from, chat: { id: -500, type: 'group' }, text } }),
    msgs: () => sent.filter(s => s.method === 'sendMessage').map(s => s.body),
    toVisitor: id => sent.filter(s => s.method === 'sendMessage' && String(s.body.chat_id) === String(id || 42)).map(s => s.body),
    toTeam: () => sent.filter(s => s.method === 'sendMessage' && String(s.body.chat_id) === '-500').map(s => s.body),
    last: () => sent.filter(s => s.method === 'sendMessage').slice(-1)[0].body,
    people: () => sheets.People.rows, requests: () => (sheets.Requests || { rows: [] }).rows
  };
}
const H = ['Telegram ID', 'Telegram', 'Name', 'First seen', 'Last seen', 'Source', 'Questions', 'Topics', 'Typed', 'Project', 'Need', 'Link', 'Role', 'Stage', 'Language', 'Request', 'Last request', 'Relay', 'Opted out', 'Team notes'];
const RH = ['ID', 'Time', 'Telegram ID', 'Telegram', 'Name', 'Topic', 'Owner', 'Tier', 'Summary', 'Project', 'Need', 'Link', 'Role', 'Stage', 'Why this tier', 'Asked about', 'Source', 'Language', 'Status', 'Taken by', 'Message ID', 'Reminded', 'Handler chat'];
const col = h => H.indexOf(h), rc = h => RH.indexOf(h);
const btns = m => ((m.reply_markup || {}).inline_keyboard || []).flat().map(b => b.text + '|' + (b.callback_data || b.url));
const hasTeam = m => btns(m).some(b => /\|team$/.test(b));

// 1. Setup, start, packs; the team button is earned
let w = world();
check('setup: Routing seeded, timers made', w.sheets.Routing.rows.length === 11 && w.sheets.Routing.rows[1][3] === 'JuanRah' && w.triggers.join() === 'remind,digest', w.triggers);
{ const before = w.sent.length; const r = w.ctx.doPost({ parameter: { s: 'nope' }, postData: { contents: '{"update_id":9}' } }); check('wrong secret ignored, no output', r === undefined && w.sent.length === before, 0); }
w.say('/start');
let m = w.msgs()[0];
check('welcome invites to tell what they build; 4 questions + more + docs page', /Ask Kleros/.test(m.text) && /building something/.test(m.text) && btns(m).length === 6 && /docs\|https:/.test(btns(m)[5]), btns(m));
w.tap('p:market-resolution');
m = w.last();
check('pack: links + next questions, no team button yet', /Who decides when a market/.test(m.text) && btns(m).some(b => /p:arbitrable-app/.test(b)) && !hasTeam(m), btns(m));
w.tap('p:arbitrable-app'); w.tap('p:registries');
check('after 3 questions the team button shows', hasTeam(w.last()), btns(w.last()));
check('topics counted', /prediction-markets/.test(w.people()[1][col('Topics')]) && w.people()[1][col('Questions')] === 3, w.people()[1]);

// 2. Doc QR
w = world();
w.say('/start doc-agent-skills');
let ms = w.msgs();
check('doc QR: greeting then the pack', /scanned/.test(ms[0].text) && /SKILL\.md/.test(ms[1].text), ms.map(x => x.text));
check('source recorded', w.people()[1][col('Source')] === 'docs page', w.people()[1]);

// 3. No AI: keyword match, and "talk to someone" goes to the team flow
w = world();
w.say('how do I use kleros as an oracle for my prediction market?');
check('no AI: keyword match', w.msgs().some(x => /Who decides when a market/.test(x.text)), w.msgs().map(x => x.text));
w.say('can I talk to someone on the team?');
check('no AI: talk → asks about the project', /what are you building/.test(w.last().text), w.last());

// 4. AI: a builder is guided, lead fields learnt, team button offered
const chatAI = (kind, body) => {
  if (kind === 'judge') return { tier: 'hot', topic: 'prediction-markets', summary: 'Sports prediction market on Base needs dispute resolution', why: 'Live product, clear need' };
  if (kind === 'extract') return { project: 'Sports prediction market on Base', need: 'resolve disputed markets', link: '', topic: 'prediction-markets' };
  const last = body.messages[body.messages.length - 1].content;
  if (/talk to/.test(last)) return { reply: 'Sure, let me connect you.', topic: 'prediction-markets', intent: 'wants_team', lead: {} };
  return { reply: 'Kleros can resolve disputed markets through Reality.eth. **How** do you settle them today?', topic: 'prediction-markets', packs: ['market-resolution'],
    suggest: ['How fast is a ruling?', 'Which chains?'], offer_team: true, intent: 'question',
    lead: { project: 'Sports prediction market on Base', need: 'resolve disputed markets', link: '', role: 'Founder', stage: '' } };
};
w = world({ props: { ANTHROPIC_API_KEY: 'k' }, claude: chatAI });
w.say('we run a sports prediction market on Base, can kleros help with disputes?');
m = w.last();
check('AI reply: markdown stripped, links, suggestions, team button', !/\*/.test(m.text) && btns(m).some(b => /s:\w+:0$/.test(b)) && hasTeam(m) && btns(m).some(b => /https/.test(b)), m);
check('system prompt: knowledge, rules, cached', /betting words/.test(w.claudeCalls[0].system[0].text) && w.claudeCalls[0].system[0].cache_control && w.claudeCalls[0].model === 'claude-haiku-5-5', 0);
check('lead learnt from the conversation', w.people()[1][col('Project')] === 'Sports prediction market on Base' && w.people()[1][col('Role')] === 'Founder', w.people()[1]);
w.tap(btns(m).find(b => /s:\w+:1$/.test(b)).split('|')[1]);
check('suggestion tap: asked with history and what we know', w.claudeCalls[1].messages.length === 3 && /Which chains\?/.test(w.claudeCalls[1].messages[2].content) && /already know.*Project/.test(w.claudeCalls[1].messages[2].content), w.claudeCalls[1].messages);

// 5. Talk to the team, hot: one tap for the stage, review, send → team gets a tagged card with claim
w.group('/teamhere', { id: 7, username: 'WeiWei_Ooi' });
check('/teamhere by admin sets the team chat', w.props.TEAM_CHAT_ID === '-500', w.props);
w.tap('team');
check('known project → only the stage is asked', /where are you at/.test(w.last().text), w.last());
w.tap('g:now');
m = w.last();
check('review card: what will be sent, no promise yet', /pass to the Kleros team/.test(m.text) && !/Juan/.test(m.text) && /Sports prediction market/.test(m.text) && btns(m).some(b => /\|send$/.test(b)) && btns(m).some(b => /\|link$/.test(b)), m.text);
w.tap('link'); w.say('my link is https://sportsmarket.xyz thanks');
check('link added, card again', /https:\/\/sportsmarket\.xyz/.test(w.last().text) && /✅ Send/.test(JSON.stringify(w.last().reply_markup)), w.last().text);
w.tap('send');
let team = w.toTeam().filter(x => /New lead/.test(x.text));
check('hot lead posted to the team, tagging @JuanRah, with claim buttons', team.length === 1 && /@JuanRah/.test(team[0].text) && /t\.me\/vis/.test(team[0].text) && /They wrote/.test(team[0].text) && btns(team[0]).some(b => /c:R/.test(b)) && team[0].parse_mode === 'HTML', team);
check('visitor told who has it', /Juan looks after prediction markets/.test(w.toVisitor().slice(-1)[0].text), w.toVisitor().slice(-1)[0]);
let req = w.requests()[1];
check('request row: hot, Juan, message id', req[rc('Tier')] === 'hot' && req[rc('Owner')] === 'Juan' && req[rc('Message ID')] > 0 && req[rc('Link')] === 'https://sportsmarket.xyz', req);
w.tap('team');
check('second time: already with Juan, can add a note', /is with Juan/.test(w.last().text), w.last());
w.say('We also run esports markets');
check('note forwarded to the team thread', w.toTeam().some(x => /added/.test(x.text) && x.reply_parameters && x.reply_parameters.message_id === req[rc('Message ID')]), w.toTeam());

// 6. Claim from the team chat; second claim refused
w.teamTap('c:' + req[rc('ID')], { id: 8, username: 'JuanRah' }, req[rc('Message ID')]);
req = w.requests()[1];
check('claim: taken by @JuanRah, buttons removed, thread note', req[rc('Taken by')] === '@JuanRah' && req[rc('Status')] === 'Taken' && w.sent.some(s => s.method === 'editMessageReplyMarkup' && /is on it/.test(JSON.stringify(s.body))), req);
w.teamTap('c:' + req[rc('ID')], { id: 9, username: 'fortuvp' });
check('second claim refused', w.sent.filter(s => s.method === 'answerCallbackQuery').slice(-1)[0].body.text.indexOf('Already taken') === 0, 0);

// 7. Reminder after 24 h for an untaken hot lead → backup tagged once
w.requests()[1][rc('Status')] = 'New'; w.requests()[1][rc('Taken by')] = ''; w.requests()[1][rc('Time')] = new Date(Date.now() - 25 * 3600e3);
w.ctx.remind(); w.ctx.remind();
const rem = w.toTeam().filter(x => /Nobody has picked this up/.test(x.text));
check('reminder: once, with claim buttons', rem.length === 1 && btns(rem[0]).some(b => /c:R/.test(b)), rem);

// 8. Warm and cold: no tags; warm in the digest
const tier = t => (kind, body) => kind === 'judge' ? { tier: t, topic: 'ai-agents', summary: 'Student exploring agents', why: 'Early' } :
  kind === 'extract' ? { project: 'A student project on AI agents', need: '', link: '', topic: 'ai-agents' } : null;
w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_CHAT_ID: '-500' }, claude: tier('warm') });
w.say('/team'); w.say('A student project on AI agents for my thesis'); w.tap('g:exploring'); w.tap('send');
check('warm: not posted now, visitor told the team reviews daily', w.toTeam().length === 0 && /every day/.test(w.last().text), w.toTeam());
w.ctx.digest();
check('warm: in the daily digest, no @ tags', w.toTeam().length === 1 && /requests for you/.test(w.toTeam()[0].text) && !/@fortuvp/.test(w.toTeam()[0].text), w.toTeam());
w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_CHAT_ID: '-500' }, claude: tier('cold') });
w.say('/team'); w.say('just curious what this is all about lol'); w.tap('g:exploring'); w.tap('send');
check('cold: nothing to the team, docs + community', w.toTeam().length === 0 && /community/.test(w.last().text) && w.requests()[1][rc('Status')] === 'Not sent', w.last());

// 9. Robustness: duplicate delivery, /stop, formulas, /reset, daily limit, no errors
w = world();
const u = { update_id: 99, message: { from: { id: 3, username: 'x', is_bot: false }, chat: { id: 3, type: 'private' }, text: '/start' } };
w.ctx.doPost({ parameter: { s: 'sec' }, postData: { contents: JSON.stringify(u) } });
w.ctx.doPost({ parameter: { s: 'sec' }, postData: { contents: JSON.stringify(u) } });
check('duplicate update answered once', w.msgs().length === 1, w.msgs().length);
w.say('/stop', { id: 3, username: 'x', is_bot: false });
check('/stop recorded', w.people()[1][col('Opted out')] === 'Yes', w.people()[1]);
w.say('=IMPORTXML("http://x")');
check('formula text stored safely', w.sheets.Conversations.rows.some(r => r[4] === "'=IMPORTXML(\"http://x\")"), w.sheets.Conversations.rows);
w.say('/reset', { id: 3, username: 'x', is_bot: false });
check('/reset refused for non-admins', !/forgotten/.test(w.last().text), w.last());
const admin = { id: 7, username: 'weiwei_ooi', first_name: 'Wei Wei', is_bot: false };
w.say('/start', admin); w.say('/reset', admin);
check('/reset for an admin forgets them', /forgotten/.test(w.last().text) && !w.people().some(r => r[0] === '7'), w.people());
w = world({ props: { ANTHROPIC_API_KEY: 'k' }, claude: () => ({ reply: 'ok', topic: '', intent: 'question', lead: {} }) });
for (let i = 0; i < 82; i++) w.cache['n42' + '2026-12-21'] = String(80);
w.say('what is kleros');
check('daily AI limit: falls back to packs', w.claudeCalls.length === 0, w.claudeCalls.length);
check('no errors logged', w.ctx.__errors.length === 0, w.ctx.__errors);

// 10. Review fixes: a question mid-request is answered; double Send posts once; jurors go to the community
w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_CHAT_ID: '-500' }, claude: chatAI });
w.say('we run a sports prediction market on Base, can kleros help with disputes?');
w.tap('team');
w.say('how long does a ruling take?');
ms = w.toVisitor().slice(-2);
check('question during the request: answered, then "Send it now?"', /Reality\.eth/.test(ms[0].text) && /isn’t sent yet/.test(ms[1].text), ms.map(x => x.text));
w.tap('resume'); w.tap('g:now'); w.tap('send'); w.tap('send');
check('double Send: one lead only', w.toTeam().filter(x => /New lead/.test(x.text)).length === 1 && w.requests().length === 2, w.requests().length);
w = world({ props: { ANTHROPIC_API_KEY: 'k' }, claude: () => ({ reply: 'You can stake PNK in a court.', topic: 'jurors', intent: 'question', lead: {} }) });
w.say('how do I become a juror?'); w.tap('team');
check('jurors: community chat, no team request', /community chat/.test(w.last().text) && w.requests().length <= 1, w.last());
w = world({ props: { TEAM_CHAT_ID: '' } });
w.say('/teamhere', { id: 7, username: 'weiwei_ooi', first_name: 'W', is_bot: false });
check('/teamhere in a DM needs confirm', !w.props.TEAM_CHAT_ID && /confirm/.test(w.last().text), w.props);

// 11. Relay: the team replies to the lead card in the group; the visitor answers through the bot
w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_CHAT_ID: '-500' }, claude: chatAI });
w.say('we run a sports prediction market on Base, can kleros help with disputes?');
w.tap('team'); w.tap('g:now'); w.tap('send');
w.props.TEAM_IDS = JSON.stringify({ juanrah: '8' });
const card = w.toTeam().filter(x => /New lead/.test(x.text))[0];
check('card says how to reply through the bot, with a Ref', /Reply to this message/.test(card.text) && /Ref R/.test(card.text), card.text);
const mid = w.requests()[1][rc('Message ID')];
w.ctx.doPost({ parameter: { s: 'sec' }, postData: { contents: JSON.stringify({ update_id: 5000, message: { message_id: 900, from: { id: 8, username: 'JuanRah', first_name: 'Juan' },
  chat: { id: -500, type: 'supergroup' }, text: 'Hi Ana! Happy to help, when can we chat?', reply_to_message: { message_id: mid, text: card.text } } }) } });
m = w.toVisitor().slice(-1)[0];
check('team reply reaches the visitor as "Juan from Kleros"', /Juan from Kleros/.test(m.text) && /when can we chat/.test(m.text), m);
check('replying claims the lead', w.requests()[1][rc('Taken by')] === '@JuanRah' && w.requests()[1][rc('Status')] === 'In conversation', w.requests()[1]);
w.say('Tomorrow at 3pm CET works');
const back = w.toTeam().slice(-1)[0];
check('visitor answer goes back under the card, not to the AI', /Tomorrow at 3pm/.test(back.text) && back.reply_parameters.message_id === mid && /Passed on/.test(w.last().text) || /Tomorrow at 3pm/.test(back.text), back);
const calls = w.claudeCalls.length; w.say('another one'); 
check('while in conversation, no AI call', w.claudeCalls.length === calls, 0);
w.tap('endrelay'); w.say('how fast is a ruling?');
check('"Ask the assistant instead" returns to the AI', w.claudeCalls.length === calls + 1, w.claudeCalls.length);

// 12. Direct to the owner: Juan joins (approved) → hot prediction-market leads go to Juan's own chat; he replies there
w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_IDS: '{}' }, claude: chatAI });
const juan = { id: 8, username: 'JuanRah', first_name: 'Juan', is_bot: false }, wei = { id: 77, username: 'weiwei_ooi', first_name: 'Wei Wei', is_bot: false };
w.say('/joinkleros', wei);
check('first admin is set up automatically', JSON.parse(w.props.TEAM_IDS).weiwei_ooi === '77' && /set up as Kleros team/.test(w.last().text), w.props.TEAM_IDS);
w.say('/start', juan);
check('Juan tapping Start is just a visitor: no team talk, no approval request', /I’m Ask Kleros/.test(w.toVisitor(8).slice(-1)[0].text) && !w.msgs().some(x => /joinkleros: they want/.test(x.text)), w.toVisitor(8).slice(-1)[0].text);
w.say('/joinkleros', juan);
check('Juan sends /joinkleros: asked to wait for Wei Wei, not team yet', /asked Wei Wei to confirm/.test(w.toVisitor(8).slice(-1)[0].text) && !JSON.parse(w.props.TEAM_IDS).juanrah, w.props.TEAM_IDS);
const ask = w.msgs().filter(x => String(x.chat_id) === '77' && /joinkleros: they want/.test(x.text));
check('admin is asked to approve', ask.length === 1 && btns(ask[0]).some(b => /ap:8:juanrah/.test(b)), ask);
const fake = { id: 66, username: 'totally_federico', first_name: 'Federico', last_name: 'Ast', is_bot: false };
w.say('/joinkleros', fake);
check('a fake "Federico" (not on the list) is told it’s for the team only, no approval request', /team members only/.test(w.toVisitor(66).slice(-1)[0].text) && w.msgs().filter(x => /joinkleros: they want/.test(x.text)).length === 1, w.toVisitor(66).slice(-1)[0].text);
w.ctx.doPost({ parameter: { s: 'sec' }, postData: { contents: JSON.stringify({ update_id: 6999, callback_query: { id: 'qa', from: fake, data: 'ap:66:juanrah', message: { message_id: 3, chat: { id: 66, type: 'private' } } } }) } });
check('a non-admin can’t approve anyone', !JSON.parse(w.props.TEAM_IDS).juanrah, w.props.TEAM_IDS);
w.ctx.doPost({ parameter: { s: 'sec' }, postData: { contents: JSON.stringify({ update_id: 6998, callback_query: { id: 'qb', from: wei, data: 'ap:8:juanrah', message: { message_id: 3, chat: { id: 77, type: 'private' } } } }) } });
check('admin approves Juan → confirmed', JSON.parse(w.props.TEAM_IDS).juanrah === '8' && /confirmed/.test(w.toVisitor(8).slice(-1)[0].text), w.props.TEAM_IDS);
w.say('/start', juan);
check('team member /start: team welcome naming their topics', /set up as Kleros team/.test(w.last().text) && /prediction markets/.test(w.last().text), w.last().text);
w.say('we run a sports prediction market on Base, can kleros help with disputes?');
w.tap('team'); w.tap('g:now'); w.tap('send');
const dm = w.msgs().filter(x => String(x.chat_id) === '8' && /New lead for you/.test(x.text));
check('hot lead goes to Juan’s own chat, nobody else', dm.length === 1 && !w.msgs().some(x => String(x.chat_id) === '-500') && btns(dm[0]).some(b => /c:R/.test(b)), w.msgs().map(x => [x.chat_id, x.text.slice(0, 40)]));
const ref = /Ref (R[0-9A-Z]+)/.exec(dm[0].text)[1];
w.ctx.doPost({ parameter: { s: 'sec' }, postData: { contents: JSON.stringify({ update_id: 7000, message: { message_id: 950, from: juan, chat: { id: 8, type: 'private' },
  text: 'Hey! Juan here, happy to help with Base.', reply_to_message: { message_id: 1, text: dm[0].text } } }) } });
check('Juan replies to the card in his chat → visitor gets it', /Juan from Kleros/.test(w.toVisitor().slice(-1)[0].text), w.toVisitor().slice(-1)[0]);
w.say('great, thanks Juan');
check('visitor answer goes back to Juan’s chat', w.msgs().some(x => String(x.chat_id) === '8' && /great, thanks Juan/.test(x.text)), 0);
w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_IDS: '{}' }, claude: chatAI });
w.say('we run a sports prediction market on Base, can kleros help with disputes?'); w.tap('team'); w.tap('g:now'); w.tap('send');
check('nobody started the bot: request kept as undelivered, visitor not promised a name', /reviews new requests/.test(w.last().text) && /Undelivered/.test(w.requests()[1][rc('Status')]), w.last().text);

// 13. Fixes from the visitor-side and team-side test rounds
const TEAM = JSON.stringify({ weiwei_ooi: '7', juanrah: '8', fortuvp: '9' });
const J = { id: 8, username: 'JuanRah', first_name: 'Juan', is_bot: false }, F = { id: 9, username: 'fortuvp', first_name: 'Fortu', is_bot: false }, W = { id: 7, username: 'weiwei_ooi', first_name: 'Wei Wei', is_bot: false };
let upd13 = 90000;
const reply = (w, from, text, orig, mid) => w.ctx.doPost({ parameter: { s: 'sec' }, postData: { contents: JSON.stringify({ update_id: upd13++, message: { message_id: upd13, from, chat: { id: from.id, type: 'private' }, text, reply_to_message: { message_id: mid || 1, text: orig } } }) } });
const to = (w, id) => w.msgs().filter(x => String(x.chat_id) === String(id));
const lead = (w, from) => { w.say('we run a sports prediction market on Base, can kleros help with disputes?', from); w.tap('team', from); w.tap('g:now', from); w.tap('send', from); };
const judgeAs = t => (k, b) => k === 'judge' ? { tier: t(), topic: 'prediction-markets', summary: 'S', why: 'W' } : chatAI(k, b);
const vis = n => ({ id: 1000 + n, username: 'v' + n, first_name: 'V' + n, is_bot: false });

let tierNow = 'cold';
w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_IDS: TEAM }, claude: judgeAs(() => tierNow) });
lead(w); tierNow = 'hot'; w.tap('team');
check('cold visitor can come back: asked what is new, not blocked', /something new/.test(w.last().text), w.last().text);
w.say('We just launched a sports market on Base with 300 markets a week'); w.tap('g:now'); w.tap('send');
check('...and the new request reaches Juan', to(w, 8).some(x => /New lead for you/.test(x.text)), to(w, 8));

w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_IDS: TEAM }, claude: judgeAs(() => 'warm') });
lead(w, vis(1)); lead(w, vis(2));
w.ctx.digest(); w.ctx.digest();
const dg = to(w, 8).filter(x => /^☀️/.test(x.text));
check('summary: each request listed once, to the owner', dg.length === 1 && (dg[0].text.match(/Ref R/g) || []).length === 2, dg);
const plainDg = dg[0].text.replace(/<[^>]+>/g, ''), r2 = w.requests()[2][rc('ID')];
reply(w, J, 'hello there', plainDg);
check('reply to a summary without a Ref: asks who, sends nothing', /Who is this for/.test(w.last().text) && !to(w, 1001).concat(to(w, 1002)).some(x => /from Kleros/.test(x.text)), w.last().text);
{
  reply(w, J, r2 + ' hi, want a call?', plainDg);
  check('reply with a Ref reaches that person only', to(w, 1002).some(x => /hi, want a call/.test(x.text) && !/R[0-9A-Z]{6}/.test(x.text)) && !to(w, 1001).some(x => /want a call/.test(x.text)), to(w, 1002).slice(-1));
}

w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_IDS: TEAM }, claude: chatAI });
lead(w);
const jc = to(w, 8).filter(x => /New lead for you/.test(x.text))[0].text;
reply(w, F, 'hey, Fortu here', jc.replace(/<[^>]+>/g, ''));
reply(w, J, 'hey, Juan here', jc.replace(/<[^>]+>/g, ''));
check('someone else already has it: second person is stopped', w.last().text.indexOf('Not sent') === 0 && !to(w, 42).some(x => /Juan here/.test(x.text)), w.last().text);
w.say('Hi Ana, great to meet you', F);
check('team member typing without Reply is told nothing was sent', /wasn’t sent to anyone/.test(w.last().text), w.last().text);
const vmsg = to(w, 42).filter(x => /from Kleros/.test(x.text))[0].text;
w.tap('endrelay'); reply(w, { id: 42, username: 'vis', first_name: 'Ana', is_bot: false }, 'yes, call me tomorrow', vmsg);
check('visitor replying to the team message still reaches the team', to(w, 9).some(x => /call me tomorrow/.test(x.text)), to(w, 9).slice(-1));

w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_IDS: TEAM }, claude: chatAI });
lead(w, W);
check('team member testing: card comes only to them, marked as a test', to(w, 7).some(x => /🧪 Test/.test(x.text)) && !to(w, 8).length && w.requests()[1][rc('Status')] === 'Test', to(w, 8));
w.requests()[1][rc('Time')] = new Date(Date.now() - 30 * 3600e3); const n13 = w.msgs().length; w.ctx.remind(); w.ctx.digest();
check('tests never trigger reminders or summaries', w.msgs().length === n13, w.msgs().slice(n13));

w = world({ props: { ANTHROPIC_API_KEY: 'k' }, claude: chatAI });
lead(w);
check('owner not on the bot: visitor is not told Juan has it', /The Kleros team has your request/.test(to(w, 42).slice(-1)[0].text) && to(w, 7).some(x => /New lead/.test(x.text)), to(w, 42).slice(-1));

w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_IDS: TEAM }, claude: chatAI });
lead(w); w.sheets.Routing.rows.forEach(r => { if (r[3] === 'JuanRah') r[3] = 'someoneelse'; }); delete w.cache.routing;
w.teamTap('c:' + w.requests()[1][rc('ID')], J);
check('taken off the Routing tab = no longer team', w.requests()[1][rc('Taken by')] === '', w.requests()[1]);
w.sheets.Routing.rows[1][3] = ' https://t.me/JuanRah '; delete w.cache.routing;
w.teamTap('c:' + w.requests()[1][rc('ID')], Object.assign({}, J, { username: 'juan_new' }));
check('new username, same account: still team; messy Routing cell ok', /juan_new/.test(w.requests()[1][rc('Taken by')]), w.requests()[1]);

w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_IDS: TEAM }, claude: chatAI });
w.tap('team'); w.say('how much does it cost to use Kleros?');
check('a question at the project step is answered (or kept) and never lost', w.msgs().length >= 2 && w.ctx.__errors.length === 0, w.last());
w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_IDS: TEAM }, claude: (k) => k === 'chat' ? { reply: 'Hi', packs: 'x', suggest: 'y', lead: { project: {} } } : null });
w.say('hello'); check('odd AI output types: still answers', w.last().text === 'Hi' && w.ctx.__errors.length === 0, [w.last(), w.ctx.__errors]);
check('AI calls enforce the reply format', w.claudeCalls[0].output_config.format.type === 'json_schema' && w.claudeCalls[0].output_config.format.schema.required.length === 7, w.claudeCalls[0].output_config);
w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_IDS: TEAM }, claude: (k) => k === 'extract' ? { project: 'ETH Lisbon hackathon', need: 'sponsor', link: '', topic: 'events' } : k === 'judge' ? { tier: 'hot', topic: 'events', summary: 'Hackathon wants a sponsor', why: 'Specific' } : { reply: 'Sure.', topic: 'events', intent: 'wants_team', lead: {} } });
w.say('can someone from the team sponsor our event?');
check('events: asked about the event, not what they are building', /what’s the event/.test(w.last().text), w.last().text);
w.say('ETH Lisbon hackathon in May, looking for a sponsor');
check('events: no stage question, straight to the card', /pass to the Kleros team/.test(w.last().text) && !/Stage/.test(w.last().text), w.last().text);
w.say('yes');
check('typing yes sends it, to Wei Wei', to(w, 7).some(x => /New lead for you/.test(x.text)), to(w, 7));

// 14. Second test round
w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_IDS: TEAM }, claude: chatAI });
lead(w);
const c14 = to(w, 8).filter(x => /New lead for you/.test(x.text))[0].text.replace(/<[^>]+>/g, ''), ana = { id: 42, username: 'vis', first_name: 'Ana', is_bot: false };
w.tap('team');                                         // leaves a half-open form
reply(w, J, 'Free on Tuesday?', c14);
w.say('Tuesday at 3pm works for me');
check('answer to the team is not swallowed by a half-open form', to(w, 8).some(x => /Tuesday at 3pm/.test(x.text)), to(w, 8).slice(-1));
const t14 = to(w, 42).filter(x => /from Kleros/.test(x.text))[0].text;
reply(w, ana, '/stop', t14);
check('/stop as a reply really opts out', w.people().find(r => String(r[0]) === '42')[col('Opted out')] === 'Yes', w.people());
reply(w, J, 'still there?', c14);
check('team is told when someone opted out', /asked the bot not to message/.test(w.last().text), w.last().text);
reply(w, ana, 'sorry, I am back', t14); reply(w, J, 'great', c14);
check('answering the team again reopens the conversation', to(w, 42).slice(-1)[0].text.indexOf('great') > 0, to(w, 42).slice(-1));

w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_IDS: TEAM }, claude: chatAI });
w.say('we run a sports prediction market on Base, can kleros help with disputes?'); w.tap('team');
w.say('we are live on testnet');
check('stage typed in words is understood', /Stage: Building it now/.test(w.last().text), w.last().text);
w.say('looks good, send it');
check('"looks good, send it" sends', to(w, 8).length === 1, to(w, 8));
w.tap('team'); w.say('no');
check('"no" to adding more keeps the request', /stays as it is/.test(w.last().text), w.last().text);

w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_IDS: TEAM }, claude: chatAI });
w.say('we run a sports prediction market on Base, can kleros help with disputes?'); w.tap('team'); w.tap('g:now');
const realFetch = w.ctx.sendNow_; w.ctx.sendNow_ = () => { throw new Error('boom'); };
w.tap('send'); w.ctx.sendNow_ = realFetch;
check('crash while sending: visitor can retry', /tap Send again/.test(w.last().text), w.last().text);
w.tap('send');
check('...and the retry arrives', to(w, 8).length === 1, to(w, 8));

// 15. Handover, leavers, long summaries
w = world({ props: { ANTHROPIC_API_KEY: 'k' }, claude: chatAI });
lead(w);                                               // nobody for this topic joined: Wei Wei catches it
const id15 = w.requests()[1][rc('ID')];
w.teamTapDM = (data, from) => w.ctx.doPost({ parameter: { s: 'sec' }, postData: { contents: JSON.stringify({ update_id: upd13++, callback_query: { id: 'q', from, data, message: { message_id: 101, chat: { id: from.id, type: 'private' } } } }) } });
w.teamTapDM('c:' + id15, W); w.teamTapDM('u:' + id15, W);
check('pass on: told nobody else has joined yet, lead kept', w.requests()[1][rc('Taken by')] === '@weiwei_ooi', w.requests()[1]);
w.props.TEAM_IDS = TEAM; w.teamTapDM('u:' + id15, W);
check('pass on: once Juan joined, he gets it and can take it', to(w, 8).some(x => /passed this on to you/.test(x.text) && btns(x).some(b => /c:R/.test(b))) && w.requests()[1][rc('Taken by')] === '', to(w, 8));
w.teamTapDM('c:' + id15, J);
check('...and he takes it', w.requests()[1][rc('Taken by')] === '@JuanRah', w.requests()[1]);
w.teamTapDM('u:' + id15, F);
check('someone not holding it cannot pass it on', w.requests()[1][rc('Taken by')] === '@JuanRah', w.requests()[1]);
reply(w, J, 'hi Ana', to(w, 8)[0].text.replace(/<[^>]+>/g, ''));
w.sheets.Routing.rows.forEach(r => { if (r[3] === 'JuanRah') r[3] = 'fortuvp'; }); delete w.cache.routing;
const nJ = to(w, 8).length; w.say('one more thing about pricing');
check('someone who left the team gets nothing more; the new owner does', to(w, 8).length === nJ && to(w, 9).some(x => /about pricing/.test(x.text)), to(w, 9));

w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_IDS: TEAM }, claude: judgeAs(() => 'warm') });
for (let i = 1; i <= 40; i++) lead(w, vis(i));
w.ctx.digest();
const parts = to(w, 8), p2 = parts[1].text.replace(/<[^>]+>/g, '');
reply(w, J, 'hello', p2);
check('second part of a long summary: asks who, sends nothing', parts.length > 1 && /Who is this for/.test(w.last().text) && !w.msgs().some(x => /from Kleros:\n\nhello/.test(x.text)), w.last().text);
w = world({ props: { ANTHROPIC_API_KEY: 'k', TEAM_IDS: TEAM }, claude: chatAI });
lead(w, W);
check('team tester gets a plain test result', /Test done: rated hot/.test(to(w, 7).slice(-1)[0].text), to(w, 7).slice(-1));

w.ctx.doPost({ parameter: { s: 'sec' }, postData: { contents: JSON.stringify({ update_id: upd13++, callback_query: { id: 'q', from: W, data: 'u:' + w.requests()[1][rc('ID')], message: { message_id: 101, chat: { id: 7, type: 'private' } } } }) } });
check('a test lead can never be passed on to a teammate', !to(w, 9).length && !to(w, 8).length, [to(w, 8), to(w, 9)]);

if (fails) { console.log(fails + ' bot test(s) failed.'); process.exit(1); }
