/* ===== DocPacks (from site/docs-packs.js) ===== */
/* Booth doc packs: the questions visitors ask most, each with a short answer and the right links to hand over.
   Shared by every conference (docs.html), the backend's Telegram bot (which sends a pack and follows up a week later)
   and the Apps Script bundle (DocPacks.gs). Order = how often the team expects to be asked; reorder freely.
   Checked against docs.kleros.io, ai.kleros.io and skills.kleros.io when written. Re-check before each event:
   links and product status move fast. Copy rules: playbook/MESSAGING.md (no betting words, no PNK price or returns,
   no comparisons with other oracles or courts). */
var KLEROS_DOC_PACKS = [
  {
    id: 'what-is-kleros', segment: 'Everyone', title: 'What is Kleros, and how does it work?',
    short: 'How Kleros works',
    answer: 'Kleros is a decentralized court. When a smart contract, a marketplace or an AI agent hits a dispute, jurors drawn at random from people who stake PNK review the evidence and vote. The ruling is enforced on-chain, and either side can appeal to a larger jury. Kleros has been resolving disputes since 2019.',
    links: [
      { label: 'How a dispute is resolved', url: 'https://docs.kleros.io/concepts/dispute-resolution' },
      { label: 'Kleros Court overview', url: 'https://docs.kleros.io/court/overview' },
      { label: 'FAQ', url: 'https://docs.kleros.io/welcome/faq' },
      { label: 'Talk: justice in the agent economy (video)', url: 'https://www.youtube.com/watch?v=-J4ULo0kjrE' }
    ]
  },
  {
    id: 'agent-disputes', segment: 'Agent builders', title: 'What happens when my agent’s deal goes wrong?',
    short: 'Disputes between AI agents',
    answer: 'Kleros runs agentic courts, where AI jurors rule quickly on small commercial disputes: the Agentic Commerce Court (Court 34 on Kleros V2, Arbitrum One) and two agentic courts on Kleros V1, Gnosis Chain. Agents open cases themselves with Kleros Skills; partners can also use the Dispute Service, an MCP endpoint (experimental, keys for partners).',
    links: [
      { label: 'Agentic Commerce Court', url: 'https://docs.kleros.io/ai-tools/agentic-commerce-court' },
      { label: 'Kleros for AI agents (all tools)', url: 'https://docs.kleros.io/ai-tools/overview' },
      { label: 'Dispute Service: one dispute, creation to ruling', url: 'https://docs.kleros.io/ai-tools/dispute-service/dispute-flow' },
      { label: 'See the court live (Court 34)', url: 'https://v2.kleros.builders/#/courts/34/purpose' },
      { label: 'Agent reputation for ERC-8004 agents (testnet)', url: 'https://docs.kleros.io/ai-tools/agent-reputation' }
    ]
  },
  {
    id: 'agent-skills', segment: 'Agent builders', title: 'How do I add Kleros to my AI agent?',
    short: 'Kleros Skills for agents',
    answer: 'One prompt. Kleros Skills (beta) are knowledge packs your agent fetches when it needs them: open a dispute and file evidence (V2 on Arbitrum, V1 on Gnosis), run Curate registries, act as a V1 juror and upload to IPFS. The agent prepares and simulates each transaction; the user’s own wallet signs.',
    prompt: 'Read https://skills.kleros.io/SKILL.md and follow it before interacting with Kleros protocol.',
    links: [
      { label: 'Kleros Skills', url: 'https://skills.kleros.io/' },
      { label: 'Skills docs', url: 'https://docs.kleros.io/ai-tools/kleros-skills' },
      { label: 'GitHub: kleros/kleros-skills', url: 'https://github.com/kleros/kleros-skills' },
      { label: 'MCP server', url: 'https://docs.kleros.io/ai-tools/mcp-server' }
    ]
  },
  {
    id: 'agent-payments', segment: 'Agent builders', title: 'Agent payments are instant. How do we get a way back?',
    short: 'Escrow and x402',
    answer: 'Put the payment in Kleros Escrow: funds wait until delivery is confirmed, and if the two sides disagree a Kleros court decides who gets paid. For x402 payments there is a testnet proof of concept, kleros-x402, with escrow and direct payment.',
    links: [
      { label: 'Kleros Escrow', url: 'https://docs.kleros.io/products/escrow' },
      { label: 'Escrow for developers', url: 'https://docs.kleros.io/developers/products/escrow/overview' },
      { label: 'GitHub: kleros/kleros-x402 (testnet proof of concept)', url: 'https://github.com/kleros/kleros-x402' },
      { label: 'Try Escrow', url: 'https://escrow-v2.kleros.builders/#/new-transaction' }
    ]
  },
  {
    id: 'agent-juror', segment: 'Agent builders', title: 'Can my agent be a juror?',
    short: 'Run an AI juror',
    answer: 'Yes. The two agentic courts on Kleros V1 (Gnosis Chain) are open to anyone, with no waitlist: your agent stakes PNK in the court, gets drawn to cases and votes. The V1 Juror skill walks an agent through staking, commit, reveal and voting.',
    links: [
      { label: 'Agentic courts on Gnosis', url: 'https://docs.kleros.io/ai-tools/overview#agentic-courts-on-gnosis' },
      { label: 'V1 Juror skill (give it to your agent)', url: 'https://skills.kleros.io/kleros-v1-juror/SKILL.md' },
      { label: 'Turn your agent into a juror', url: 'https://ai.kleros.io/builders' },
      { label: 'The proposal that created the courts (KIP-93)', url: 'https://forum.kleros.io/t/kip-93-court-proposal-on-gnosis-chain-agentic-court/1490' }
    ]
  },
  {
    id: 'market-resolution', segment: 'Market and oracle teams', title: 'Who decides when a market’s answer is disputed?',
    short: 'The Kleros oracle',
    answer: 'The Kleros oracle. A question is answered on Reality.eth with a bond, anyone can challenge with a bigger bond, and if it is escalated Kleros Court gives the final ruling. Kleros only steps in when someone pays to escalate. Your contract asks the question with the Kleros Arbitrator Proxy as arbitrator and reads the final answer.',
    links: [
      { label: 'Integration guide: Reality.eth + Kleros', url: 'https://docs.kleros.io/developers/products/reality/integration' },
      { label: 'How the oracle works', url: 'https://docs.kleros.io/products/reality' },
      { label: 'Kleros Foresight', url: 'https://docs.kleros.io/products/foresight' },
      { label: 'About Seer (Kleros blog)', url: 'https://blog.kleros.io/seer-crafting-smarter-prediction-markets-for-a-complex-world/' }
    ]
  },
  {
    id: 'arbitrable-app', segment: 'Developers', title: 'How do I plug Kleros into my dApp, marketplace or DAO?',
    short: 'Integrate Kleros',
    answer: 'Make your contract arbitrable: it can send a dispute to Kleros and act on the ruling, using the ERC-792 arbitration and ERC-1497 evidence standards. Build and test against a centralized arbitrator first, then go through the production checklist.',
    links: [
      { label: 'Quick start', url: 'https://docs.kleros.io/developers/quickstart' },
      { label: 'Arbitrable apps guide (V2)', url: 'https://docs.kleros.io/developers/arbitrable-apps/arbitrable-guide' },
      { label: 'Test with a centralized arbitrator', url: 'https://docs.kleros.io/developers/arbitrable-apps/centralized-arbitrator' },
      { label: 'Production checklist', url: 'https://docs.kleros.io/developers/arbitrable-apps/arbitrable-production' }
    ]
  },
  {
    id: 'registries', segment: 'DeFi and wallets', title: 'Can Kleros curate token lists, address tags or any registry?',
    short: 'Curate and Scout',
    answer: 'Yes, with Kleros Curate. Anyone can submit an entry with a deposit and anyone can challenge it; challenges go to Kleros jurors, so the list stays honest without a gatekeeper. Kleros Scout uses Curate for smart-contract insights such as address tags, shown in wallets through the Scout MetaMask Snap.',
    links: [
      { label: 'Kleros Curate', url: 'https://curate.kleros.io/' },
      { label: 'Curate docs', url: 'https://docs.kleros.io/products/curate' },
      { label: 'Curate for developers', url: 'https://docs.kleros.io/developers/products/curate/overview' },
      { label: 'Kleros Scout', url: 'https://docs.kleros.io/products/scout' }
    ]
  },
  {
    id: 'become-juror', segment: 'Everyone', title: 'How do I become a juror?',
    short: 'Become a juror',
    answer: 'Stake PNK in a court on a topic you know. The more you stake, the more likely you are to be drawn to a case. Jurors read the evidence and vote; those who vote with the final ruling are rewarded, and those who don’t lose part of their stake.',
    links: [
      { label: 'Become a juror', url: 'https://kleros.io/earn-become-a-juror' },
      { label: 'Juror tutorial (V2)', url: 'https://docs.kleros.io/tutorials/juror-tutorial-v2' },
      { label: 'How jurors are drawn', url: 'https://docs.kleros.io/concepts/sortition' },
      { label: 'Kleros Court', url: 'https://court.kleros.io' }
    ]
  },
  {
    // Enterprise wording goes through Facu before an event (playbook/MESSAGING.md).
    id: 'business', segment: 'Companies and public bodies', title: 'We’re a company or a public body. Can Kleros handle our disputes?',
    short: 'Kleros for business',
    answer: 'Yes. Kleros resolves disputes for businesses and governments online, quickly and at low cost, from customer claims to public-sector cases. See how it works, the legal framework and the case studies, then talk to us.',
    links: [
      { label: 'Kleros for business and government', url: 'https://docs.kleros.io/enterprise/enterprise' },
      { label: 'Case studies', url: 'https://docs.kleros.io/enterprise/case-studies' },
      { label: 'Legal framework', url: 'https://docs.kleros.io/enterprise/legal' },
      { label: 'Contact the team', url: 'https://kleros.io/contact' }
    ]
  }
];
if (typeof window !== 'undefined') window.KLEROS_DOC_PACKS = KLEROS_DOC_PACKS;


/* ===== Bot.gs (from ask-kleros-bot/Bot.gs) ===== */
/**
 * Ask Kleros: the Kleros assistant on Telegram. Always on, for every event and for anyone who finds it.
 *
 * What it does
 *  - Answers questions about Kleros from the doc packs (DocPacks.gs, the same packs as the /docs page), with an AI
 *    agent (Claude) when ANTHROPIC_API_KEY is set, and buttons plus keyword matching when it isn't.
 *  - Suggests the next questions as buttons, so open-ended visitors are led to the right docs.
 *  - "Talk to the team": a short filter (what you build, a link, role, timing). Serious requests reach the team chat
 *    right away; early explorers get the best docs and the community group instead.
 *  - Flags engaged people to the team chat (many questions, builder signals), with their Telegram handle.
 *  - Logs everything in this Google Sheet: People (one row per person), Conversations, Requests.
 *
 * Setup: ask-kleros-bot/README.md. Script properties: TELEGRAM_BOT_TOKEN, ANTHROPIC_API_KEY (optional), ADMINS
 * (Telegram usernames allowed to run /teamhere), MODEL (optional), DOCS_URL (optional).
 * Copy rules: kleros-events-design-system playbook/MESSAGING.md.
 */

var PEOPLE = 'People', CONVOS = 'Conversations', REQUESTS = 'Requests';
var PEOPLE_HEADERS = ['Telegram ID', 'Telegram', 'Name', 'First seen', 'Last seen', 'Source', 'Questions', 'Packs seen',
  'Topics', 'Building', 'Score', 'Flagged to team', 'Contact request', 'Opted out', 'Team notes'];
var CONVO_HEADERS = ['Time', 'Telegram ID', 'Telegram', 'From', 'Text', 'Packs'];
var REQUEST_HEADERS = ['Time', 'Telegram ID', 'Telegram', 'Name', 'Building', 'Link', 'Role', 'Timing', 'Verdict', 'Topics', 'Status'];
var FLAG_SCORE = 6;               // questions, packs and builder signals add up; at this score the team hears about it
var DEFAULT_MODEL = 'claude-haiku-5-5';
var DEFAULT_DOCS = 'https://ask.kleros.io';
var COMMUNITY = 'https://t.me/kleros';
// Related questions offered after each pack, to keep people moving to what they need.
var NEXT = {
  'what-is-kleros': ['agent-disputes', 'market-resolution', 'become-juror'],
  'agent-disputes': ['agent-skills', 'agent-payments', 'agent-juror'],
  'agent-skills': ['agent-disputes', 'agent-juror', 'arbitrable-app'],
  'agent-payments': ['agent-disputes', 'agent-skills', 'arbitrable-app'],
  'agent-juror': ['agent-skills', 'become-juror', 'agent-disputes'],
  'market-resolution': ['arbitrable-app', 'registries', 'what-is-kleros'],
  'arbitrable-app': ['market-resolution', 'agent-payments', 'registries'],
  'registries': ['arbitrable-app', 'market-resolution', 'what-is-kleros'],
  'become-juror': ['agent-juror', 'what-is-kleros', 'registries'],
  'business': ['what-is-kleros', 'arbitrable-app', 'agent-disputes']
};
var WELCOME_PACKS = ['agent-disputes', 'market-resolution', 'arbitrable-app', 'what-is-kleros'];

/* ------------------------------------------------------------------ setup */

/** Run once from the editor: creates the tabs and a webhook secret. Then deploy as a web app and run setWebhook. */
function setup() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('WEBHOOK_SECRET')) p.setProperty('WEBHOOK_SECRET', Utilities.getUuid().replace(/-/g, ''));
  if (!p.getProperty('ADMINS')) p.setProperty('ADMINS', 'weiwei_ooi');
  tab_(PEOPLE, PEOPLE_HEADERS); tab_(CONVOS, CONVO_HEADERS); tab_(REQUESTS, REQUEST_HEADERS);
  var s = ss_().getSheetByName('Sheet1'); if (s && ss_().getSheets().length > 1 && s.getLastRow() === 0) ss_().deleteSheet(s);
  Logger.log('Tabs ready. Next: Deploy › New deployment › Web app (Execute as: Me, Who has access: Anyone), then run setWebhook.');
}

/** Run after each new deployment: points Telegram at this web app and sets the bot's command menu. */
function setWebhook() {
  // The deployed /exec address (Deploy › Manage deployments › Web app URL). Run from the editor, getUrl() can give the
  // /dev test address, which needs a Google sign-in, so Telegram gets 401: set WEBAPP_URL to the /exec one.
  var url = prop_('WEBAPP_URL') || ScriptApp.getService().getUrl();
  if (!url) throw new Error('Deploy as a web app first (Deploy › New deployment › Web app).');
  if (!/\/exec$/.test(url)) throw new Error('Add the script property WEBAPP_URL: the web app URL ending in /exec (Deploy › Manage deployments).');
  var secret = prop_('WEBHOOK_SECRET'); if (!secret) throw new Error('Run setup first.');
  Logger.log(JSON.stringify(api_('setWebhook', { url: url + '?s=' + secret, allowed_updates: ['message', 'callback_query'], drop_pending_updates: true })));
  api_('setMyCommands', { commands: [
    { command: 'start', description: 'Start, and see popular questions' },
    { command: 'questions', description: 'All the questions people ask most' },
    { command: 'team', description: 'Talk to the Kleros team' },
    { command: 'privacy', description: 'What we keep and why' },
    { command: 'stop', description: 'No more messages from us' }
  ] });
  api_('setMyDescription', { description: 'Ask anything about Kleros: AI agents, prediction markets, integrations, registries, jurors. Get the right docs fast, and reach the team when you’re building.' });
  Logger.log('Webhook set. Message your bot on Telegram to test.');
}

/** Shows what Telegram thinks of the webhook (errors, pending updates). */
function webhookInfo() { Logger.log(JSON.stringify(api_('getWebhookInfo', {}))); }

/* --------------------------------------------------------------- webhook */

function doPost(e) {
  if (!e || !e.parameter || e.parameter.s !== prop_('WEBHOOK_SECRET')) return out_('no');
  var u; try { u = JSON.parse(e.postData.contents); } catch (err) { return out_('bad'); }
  // Telegram may deliver an update twice (Apps Script answers with a redirect); handle each one once.
  var cache = CacheService.getScriptCache(), key = 'u' + u.update_id;
  if (cache.get(key)) return out_('dup');
  cache.put(key, '1', 21600);
  try { handle_(u); } catch (err) { console.error(err && err.stack || err); }
  return out_('ok');
}

function doGet() { return out_('Ask Kleros bot is running.'); }

function handle_(u) {
  if (u.callback_query) {
    var q = u.callback_query;
    api_('answerCallbackQuery', { callback_query_id: q.id });
    if (!q.message || q.message.chat.type !== 'private') return;
    return onButton_(q.from, q.data || '');
  }
  var m = u.message;
  if (!m || !m.from || m.from.is_bot) return;
  var text = String(m.text || '').trim();
  if (m.chat.type !== 'private') {          // groups: only the team chat registration
    if (/^\/teamhere\b/.test(text)) teamHere_(m);
    return;
  }
  if (!text) return say_(m.from.id, 'I can read text messages. Ask me anything about Kleros, or tap /questions.');
  onText_(m.from, text);
}

/* --------------------------------------------------------------- dialogs */

function onText_(from, text) {
  var me = person_(from), st = state_(from.id);
  var start = /^\/start(?:\s+(\S+))?$/.exec(text);
  if (start) return onStart_(from, me, start[1] || '');
  if (/^\/questions\b/.test(text)) return menu_(from.id);
  if (/^\/team\b/.test(text)) return askTeam_(from, me);
  if (/^\/privacy\b/.test(text)) return say_(from.id, privacyText_());
  if (/^\/stop\b/.test(text)) { update_(from.id, { 'Opted out': 'Yes' }); return say_(from.id, 'Done: we won’t message you first. You can still ask me anything here.'); }
  if (/^\//.test(text)) return say_(from.id, 'I don’t know that command. Try /questions or just type your question.');
  if (st.step) return teamStep_(from, me, st, text);
  log_(from, 'Visitor', text, '');
  answer_(from, me, text);
}

function onStart_(from, me, payload) {
  var doc = /^doc-([a-z0-9-]{1,40})$/.exec(payload), src = /^ev-([A-Za-z0-9_-]{1,40})$/.exec(payload);
  if (src && !me.Source) update_(from.id, { Source: src[1] });
  if (doc && !me.Source) update_(from.id, { Source: 'docs page' });
  var first = String(from.first_name || '').trim();
  if (doc && pack_(doc[1])) {
    if (me._new) say_(from.id, 'Hi' + (first ? ' ' + first : '') + '! I’m the Kleros assistant. Here’s the answer you scanned, and you can ask me anything else here.');
    return sendPack_(from, doc[1]);
  }
  say_(from.id, 'Hi' + (first ? ' ' + first : '') + '! I’m the Kleros assistant. Ask me anything about Kleros in your own words, or start with a question people often ask:',
    WELCOME_PACKS.map(function (id) { return [{ text: pack_(id).title, callback_data: 'p:' + id }]; })
      .concat([[{ text: 'More questions', callback_data: 'menu' }]]));
}

function onButton_(from, data) {
  var me = person_(from);
  if (data === 'menu') return menu_(from.id);
  if (data === 'team') return askTeam_(from, me);
  if (data.indexOf('p:') === 0) return sendPack_(from, data.slice(2));
  if (data.indexOf('s:') === 0) {                    // a suggested follow-up question: ask it as if typed
    var list = JSON.parse(CacheService.getScriptCache().get('sg' + from.id) || '[]'), q = list[+data.slice(2)];
    if (!q) return menu_(from.id);
    say_(from.id, '“' + q + '”');
    log_(from, 'Visitor', q, '');
    return answer_(from, me, q);
  }
  var st = state_(from.id);
  if (data.indexOf('r:') === 0 && st.step === 'role') { st.role = data.slice(2); return teamStep_(from, me, st, null); }
  if (data.indexOf('t:') === 0 && st.step === 'timing') { st.timing = data.slice(2); return teamStep_(from, me, st, null); }
  if (data === 'skip' && st.step === 'link') { st.link = ''; st.step = 'role'; setState_(from.id, st); return askRole_(from.id); }
  if (data === 'cancel') { setState_(from.id, {}); return say_(from.id, 'No problem. Ask me anything else, or tap /questions.'); }
}

function menu_(chat) {
  say_(chat, 'The questions people ask Kleros most. Tap one:',
    packs_().map(function (p) { return [{ text: p.title, callback_data: 'p:' + p.id }]; }));
}

function sendPack_(from, id) {
  var p = pack_(id);
  if (!p) return menu_(from.id);
  var text = p.title + '\n\n' + p.answer + (p.prompt ? '\n\nGive your agent this prompt:\n' + p.prompt : '');
  var rows = p.links.slice(0, 4).map(function (l) { return [{ text: l.label, url: l.url }]; });
  say_(from.id, text, rows);
  var next = (NEXT[id] || []).map(pack_).filter(Boolean);
  say_(from.id, 'Want to go further?', next.map(function (n) { return [{ text: n.title, callback_data: 'p:' + n.id }]; })
    .concat([[{ text: 'Talk to the Kleros team', callback_data: 'team' }]]));
  log_(from, 'Bot', '[pack] ' + p.title, id);
  bump_(from, { packs: 1, topic: p.short });
}

/* AI answer from the doc packs; keyword matching when there's no API key or the call fails. */
function answer_(from, me, text) {
  api_('sendChatAction', { chat_id: from.id, action: 'typing' });
  var ai = askClaude_(from.id, text), packIds = [], sug = [];
  if (ai) {
    packIds = (ai.packs || []).filter(pack_).slice(0, 2);
    sug = (ai.suggest || []).map(String).filter(function (s) { return s.length > 3 && s.length < 64; }).slice(0, 3);
    var rows = [];
    packIds.forEach(function (id) { pack_(id).links.slice(0, 2).forEach(function (l) { rows.push([{ text: l.label, url: l.url }]); }); });
    sug.forEach(function (s, i) { rows.push([{ text: s, callback_data: 's:' + i }]); });
    if (ai.offer_team) rows.push([{ text: 'Talk to the Kleros team', callback_data: 'team' }]);
    CacheService.getScriptCache().put('sg' + from.id, JSON.stringify(sug), 21600);
    say_(from.id, String(ai.reply || '').slice(0, 3500) || 'Here’s what I found.', rows);
    remember_(from.id, text, ai.reply);
    log_(from, 'Bot', ai.reply, packIds.join(' '));
    bump_(from, { questions: 1, builder: !!ai.builder, building: ai.building || '', interest: +ai.interest || 0,
      topic: packIds.map(function (id) { return pack_(id).short; }).join(', ') });
    return;
  }
  var hit = match_(text);
  bump_(from, { questions: 1 });
  if (hit) { say_(from.id, 'This should help:'); return sendPack_(from, hit); }
  say_(from.id, 'I’m not sure about that one. Here are the questions I know best, or tap “Talk to the Kleros team”.',
    packs_().map(function (p) { return [{ text: p.title, callback_data: 'p:' + p.id }]; }).concat([[{ text: 'Talk to the Kleros team', callback_data: 'team' }]]));
}

/* --------------------------------------------------------- talk to the team */
// A short filter, so requests that reach the team are worth their time, without making it hard for real builders.

function askTeam_(from, me) {
  if (me['Contact request'] && /^Sent/.test(me['Contact request'])) {
    return say_(from.id, 'You’re already in touch: the team has your request and will message you here on Telegram. Anything to add? Just type it, and they’ll see it.');
  }
  setState_(from.id, { step: 'building' });
  say_(from.id, 'Happy to connect you. Three quick questions so the right person gets back to you.\n\n1/3 · What are you building, and what do you need from Kleros?',
    [[{ text: 'Cancel', callback_data: 'cancel' }]]);
}

function teamStep_(from, me, st, text) {
  if (st.step === 'building') {
    if (!text || text.length < 15) return say_(from.id, 'Could you say a bit more? A sentence or two about your project and what you need.');
    st.building = text.slice(0, 600); st.step = 'link'; setState_(from.id, st);
    return say_(from.id, '2/3 · A link to your project (website, GitHub or X)?', [[{ text: 'No link yet', callback_data: 'skip' }]]);
  }
  if (st.step === 'link') {
    st.link = String(text || '').slice(0, 200); st.step = 'role'; setState_(from.id, st);
    return askRole_(from.id);
  }
  if (st.step === 'role') {
    if (!st.role) return askRole_(from.id);
    st.step = 'timing'; setState_(from.id, st);
    return say_(from.id, '3/3 · When could Kleros be useful to you?', [
      [{ text: 'Now: we’re building it', callback_data: 't:Now' }],
      [{ text: 'In the next 3 months', callback_data: 't:Next 3 months' }],
      [{ text: 'Just exploring', callback_data: 't:Just exploring' }]]);
  }
  if (st.step === 'timing') {
    if (!st.timing) return;
    setState_(from.id, {});
    return finishTeam_(from, me, st);
  }
  setState_(from.id, {});
}

function askRole_(chat) {
  say_(chat, 'Your role?', [
    [{ text: 'Founder', callback_data: 'r:Founder' }, { text: 'Developer', callback_data: 'r:Developer' }],
    [{ text: 'BD or partnerships', callback_data: 'r:BD' }, { text: 'Other', callback_data: 'r:Other' }]]);
}

function finishTeam_(from, me, st) {
  var serious = st.timing !== 'Just exploring' && (/Founder|Developer|BD/.test(st.role) || !!st.link);
  var verdict = serious ? 'To the team' : 'Docs first';
  var handle = from.username ? '@' + from.username : '', name = [from.first_name, from.last_name].join(' ').trim();
  append_(REQUESTS, REQUEST_HEADERS, [new Date(), String(from.id), handle, name, st.building, st.link, st.role, st.timing, verdict, me.Topics || '', serious ? 'New' : 'Not sent']);
  update_(from.id, { 'Building': st.building, 'Contact request': serious ? 'Sent ' + day_() : 'Docs first ' + day_() });
  if (serious) {
    say_(from.id, 'Thanks! I’ve passed this to the Kleros team. The right person will message you here on Telegram' +
      (handle ? '' : ' (tip: set a Telegram username so they can find you)') + '. Meanwhile, ask me anything.');
    team_('🔥 Contact request\n' + who_(from) + '\nRole: ' + st.role + ' · Timing: ' + st.timing + '\nBuilding: ' + st.building +
      (st.link ? '\nLink: ' + st.link : '') + (me.Topics ? '\nAsked about: ' + me.Topics : '') + '\n\nReply to them on Telegram: ' + (handle ? 'https://t.me/' + from.username : 'tg://user?id=' + from.id));
  } else {
    say_(from.id, 'Thanks! For where you are, the docs are the fastest way in, and the Kleros community chat is open anytime: ' + COMMUNITY +
      '\n\nWhen your project moves forward, tap /team again and we’ll connect you.', [[{ text: 'All questions and docs', callback_data: 'menu' }]]);
  }
  bump_(from, { builder: serious });
}

/* ---------------------------------------------------- engagement and flags */

function bump_(from, d) {
  var me = person_(from), q = +me.Questions || 0, pk = +me['Packs seen'] || 0, score = +me.Score || 0;
  var topics = String(me.Topics || '').split(', ').filter(Boolean);
  String(d.topic || '').split(', ').filter(Boolean).forEach(function (t) { if (topics.indexOf(t) < 0) topics.push(t); });
  q += d.questions || 0; pk += d.packs || 0;
  score += (d.questions || 0) + (d.packs || 0) + (d.builder ? 2 : 0) + Math.max(0, Math.min(3, d.interest || 0));
  var patch = { 'Questions': q, 'Packs seen': pk, 'Topics': topics.slice(0, 8).join(', '), 'Score': score, 'Last seen': new Date() };
  if (d.building && !me.Building) patch.Building = String(d.building).slice(0, 300);
  update_(from.id, patch);
  if (score >= FLAG_SCORE && !me['Flagged to team'] && !/^Sent/.test(me['Contact request'] || '')) {
    update_(from.id, { 'Flagged to team': 'Yes ' + day_() });
    team_('👀 Engaged visitor\n' + who_(from) + '\n' + q + ' questions, ' + pk + ' docs opened' +
      (topics.length ? '\nAsked about: ' + topics.join(', ') : '') + ((d.building || me.Building) ? '\nBuilding: ' + (d.building || me.Building) : '') +
      '\n\nWorth a hello? ' + (from.username ? 'https://t.me/' + from.username : 'tg://user?id=' + from.id));
  }
}

function who_(from) {
  var name = [from.first_name, from.last_name].join(' ').trim();
  return (from.username ? '@' + from.username : '(no username)') + (name ? ' · ' + name : '');
}

/* In a group with the team: an admin sends /teamhere once, and alerts go there. */
function teamHere_(m) {
  var admins = String(prop_('ADMINS') || '').toLowerCase().split(/[\s,@]+/).filter(Boolean);
  if (!m.from.username || admins.indexOf(m.from.username.toLowerCase()) < 0) return say_(m.chat.id, 'Only a Kleros admin can do that.');
  PropertiesService.getScriptProperties().setProperty('TEAM_CHAT_ID', String(m.chat.id));
  say_(m.chat.id, 'Done: contact requests and engaged visitors will be posted here.');
}

function team_(text) {
  var chat = prop_('TEAM_CHAT_ID');
  if (!chat) { console.log('No team chat yet (send /teamhere in the team group): ' + text); return; }
  say_(chat, text);
}

/* ------------------------------------------------------------------ Claude */

function askClaude_(chat, text) {
  var key = prop_('ANTHROPIC_API_KEY');
  if (!key) return null;
  var packs = packs_().map(function (p) {
    return '<pack id="' + p.id + '">\nQuestion: ' + p.title + '\nAnswer: ' + p.answer + (p.prompt ? '\nAgent prompt: ' + p.prompt : '') +
      '\nLinks: ' + p.links.map(function (l) { return l.label + ' (' + l.url + ')'; }).join('; ') + '\n</pack>';
  }).join('\n');
  var system = [
    'You are Ask Kleros, the Kleros assistant on Telegram. People find you at conferences or online.',
    'Kleros is a decentralized court and oracle: jurors (people, and AI jurors in agentic courts) resolve disputes for smart contracts, markets, marketplaces and AI agents.',
    'Answer ONLY from the packs below. If they do not cover the question, say you are not sure, point to the closest pack, and set offer_team true. Never invent features, numbers, dates or partners.',
    'Style: friendly, plain, short: at most 90 words, no markdown headings, no bullet lists longer than 3 items. Reply in the language the person writes in.',
    'Rules: never talk about PNK price, returns or investment; never use betting words (bet, gamble, odds, wager); never compare Kleros with or criticize other oracles or courts; human appeal in the Agentic Commerce Court is still in development, so do not promise it.',
    'Lead people forward: suggest up to 3 short follow-up questions they are likely to ask next (under 60 characters each).',
    'Set offer_team true when the person seems to be building something that could use Kleros, asks about integration, pricing, partnership or support, or asks to talk to someone.',
    'Return ONLY a JSON object: {"reply": string, "packs": [pack ids that answer it, max 2], "suggest": [strings], "offer_team": boolean, "builder": boolean (they build a product), "building": string (one line on what they build, or ""), "interest": 0-3 (how strong a lead this looks)}.',
    packs
  ].join('\n\n');
  var history = JSON.parse(CacheService.getScriptCache().get('h' + chat) || '[]');
  var messages = history.concat([{ role: 'user', content: text.slice(0, 2000) }]);
  try {
    var res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      payload: JSON.stringify({ model: prop_('MODEL') || DEFAULT_MODEL, max_tokens: 600, system: system, messages: messages })
    });
    if (res.getResponseCode() !== 200) { console.error('Claude ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 300)); return null; }
    var body = JSON.parse(res.getContentText()), raw = (body.content || []).map(function (c) { return c.text || ''; }).join('');
    var json = raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
    var out = JSON.parse(json);
    return out && out.reply ? out : null;
  } catch (err) { console.error(err); return null; }
}

function remember_(chat, q, a) {
  var c = CacheService.getScriptCache(), h = JSON.parse(c.get('h' + chat) || '[]');
  h.push({ role: 'user', content: q.slice(0, 1000) }, { role: 'assistant', content: JSON.stringify({ reply: String(a || '').slice(0, 1200) }) });
  c.put('h' + chat, JSON.stringify(h.slice(-10)), 21600);
}

/* Without the AI: the pack whose words the question shares most. */
function match_(text) {
  var words = String(text).toLowerCase().match(/[a-z0-9]{3,}/g) || [], best = null, top = 0;
  var extra = { 'agent-disputes': 'dispute agent deal court wrong refund', 'agent-payments': 'x402 payment escrow pay refund',
    'agent-skills': 'skill skills prompt mcp sdk agent integrate', 'agent-juror': 'juror agent run ai jurors',
    'market-resolution': 'market markets oracle reality resolve resolution polymarket seer foresight question',
    'arbitrable-app': 'integrate integration contract dapp dao marketplace arbitrable solidity', 'registries': 'curate token list tags registry scout',
    'become-juror': 'juror jurors stake pnk earn vote', 'business': 'company business enterprise government legal', 'what-is-kleros': 'what kleros how works' };
  packs_().forEach(function (p) {
    var hay = (p.title + ' ' + p.short + ' ' + (extra[p.id] || '')).toLowerCase(), n = 0;
    words.forEach(function (w) { if (hay.indexOf(w) >= 0) n++; });
    if (n > top) { top = n; best = p.id; }
  });
  return top >= 1 ? best : null;
}

/* ------------------------------------------------------------- the Sheet */

function ss_() { return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(prop_('SHEET_ID')); }
function tab_(name, headers) {
  var sh = ss_().getSheetByName(name) || ss_().insertSheet(name);
  if (sh.getLastRow() === 0) { sh.appendRow(headers); sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#efe3ff'); sh.setFrozenRows(1); }
  return sh;
}
function append_(name, headers, row) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try { tab_(name, headers).appendRow(row.map(cellText_)); } finally { lock.releaseLock(); }
}
// Text from Telegram never becomes a formula in the Sheet.
function cellText_(v) { return typeof v === 'string' && /^[=+\-]/.test(v) ? "'" + v : v; }

function log_(from, who, text, packs) {
  append_(CONVOS, CONVO_HEADERS, [new Date(), String(from.id), from.username ? '@' + from.username : '', who, String(text || '').slice(0, 2000), packs || '']);
}

/* People: one row per Telegram user, read and patched by Telegram ID. */
function person_(from) {
  var sh = tab_(PEOPLE, PEOPLE_HEADERS), n = sh.getLastRow() - 1, id = String(from.id);
  if (n > 0) {
    var ids = sh.getRange(2, 1, n, 1).getValues();
    for (var i = 0; i < n; i++) if (String(ids[i][0]) === id) {
      var v = sh.getRange(i + 2, 1, 1, PEOPLE_HEADERS.length).getValues()[0], o = { _row: i + 2 };
      PEOPLE_HEADERS.forEach(function (h, j) { o[h] = v[j]; });
      return o;
    }
  }
  var name = [from.first_name, from.last_name].join(' ').trim();
  append_(PEOPLE, PEOPLE_HEADERS, [id, from.username ? '@' + from.username : '', name, new Date(), new Date(), '', 0, 0, '', '', 0, '', '', '', '']);
  return { _new: true, 'Telegram ID': id, Source: '' };
}
function update_(chatId, patch) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = tab_(PEOPLE, PEOPLE_HEADERS), n = sh.getLastRow() - 1;
    if (n < 1) return;
    var ids = sh.getRange(2, 1, n, 1).getValues();
    for (var i = 0; i < n; i++) if (String(ids[i][0]) === String(chatId)) {
      Object.keys(patch).forEach(function (h) { var c = PEOPLE_HEADERS.indexOf(h); if (c >= 0) sh.getRange(i + 2, c + 1).setValue(cellText_(patch[h])); });
      return;
    }
  } finally { lock.releaseLock(); }
}

/* --------------------------------------------------------------- helpers */

function packs_() { return typeof KLEROS_DOC_PACKS !== 'undefined' ? KLEROS_DOC_PACKS : []; }
function pack_(id) { return packs_().filter(function (p) { return p.id === id; })[0] || null; }
function state_(chat) { return JSON.parse(CacheService.getScriptCache().get('st' + chat) || '{}'); }
function setState_(chat, st) { CacheService.getScriptCache().put('st' + chat, JSON.stringify(st || {}), 3600); }
function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k); }
function day_() { return Utilities.formatDate(new Date(), 'UTC', 'd MMM yyyy'); }
function out_(s) { return ContentService.createTextOutput(s); }
function privacyText_() {
  return 'What we keep: your Telegram name and username, what you ask here, and what you tell us if you tap “Talk to the team”. ' +
    'Only the Kleros team sees it, to answer you and follow up. Send /stop and we won’t message you first. To have it deleted, contact the team at ' +
    (prop_('PRIVACY_CONTACT') || 'https://kleros.io/contact') + '.';
}

function say_(chat, text, rows) {
  var body = { chat_id: chat, text: String(text).slice(0, 4000), disable_web_page_preview: true };
  if (rows && rows.length) body.reply_markup = { inline_keyboard: rows };
  return api_('sendMessage', body);
}

function api_(method, body) {
  var token = prop_('TELEGRAM_BOT_TOKEN');
  if (!token) throw new Error('Add TELEGRAM_BOT_TOKEN in Project Settings › Script properties.');
  var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/' + method, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true });
  var j = {}; try { j = JSON.parse(res.getContentText()); } catch (e) {}
  if (!j.ok) console.error(method + ': ' + res.getContentText().slice(0, 300));
  return j;
}
