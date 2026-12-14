// GENERATED from site/matching.js by scripts/apps-script-bundle.sh. Do not edit; edit site/matching.js and rerun.
/**
 * Kleros lead matching engine and form rules.
 *
 * One file, three homes:
 *   - Browser: loaded by index.html, connect.html and admin.html (and used for demo mode).
 *   - Google Apps Script: scripts/apps-script-bundle.sh copies it to Matching.gs and into the bundle.
 *   - Node: tests and the post-event scripts (module.exports at the end).
 *
 * Plain ES5 on purpose so it runs unchanged in all three.
 * Edit KLEROS_USE_CASES / POSITION_WEIGHT to tune how leads are routed, and bump MATCHING_VERSION.
 *
 * `focus: true` marks the current pipeline priorities. Only focus use cases
 * can produce a Hot lead, they win ties against the other tracks, and their `card` is a large card on the form.
 */

var MATCHING_VERSION = '2027.2';

var KLEROS_USE_CASES = [
  // ---- Pipeline focus ----
  {
    id: 'ai',
    focus: true,
    showcase: true,
    label: 'AI Agents & Agentic Economy',
    short: 'AI agents',
    tagline: 'Dispute resolution for agent deals and payments',
    product: 'Agentic Court, Kleros Dispute Service (MCP), verified-agent registry',
    pitch: 'When an agent deal goes wrong, Kleros gives it a dispute route: recorded mandate and evidence, a jury ruling, and a remedy your team can defend.',
    link: 'https://ai.kleros.io',
    linkText: 'Kleros for AI agents',
    owner: 'AI Partnerships',
    card: { label: 'Disputes for AI Agents', title: 'AI Agents', sub: 'Who\'s accountable when an agent deal goes wrong',
      icon: '<rect x="5" y="7" width="14" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9 16h6M2 12h3M19 12h3"/>' },
    keywords: ['ai', 'agent', 'agents', 'agentic', 'llm', 'autonomous', 'olas', 'autonolas', 'virtuals', 'fetch.ai',
      'bittensor', 'ritual', 'eliza', 'x402', 'erc-8004', '8004', 'a2a', 'mcp', 'agentkit', 'giza', 'nevermined',
      'skyfire', 'payman', 'crossmint', 'inference', 'gpt', 'assistant', 'machine learning', 'ml', 'copilot', 'bot', 'bots',
      'mandate', 'delegat', 'agent payment', 'robot', 'clawbank', 'llms', 'ai model', 'language model', 'frontier', 'agentic commerce', 'triage']
  },
  {
    id: 'prediction',
    focus: true,
    showcase: true,
    label: 'Prediction Markets & Oracles',
    short: 'Prediction markets',
    tagline: 'Fast, disputable market resolution with an AI oracle',
    product: 'Kleros AI oracle + Court (Reality.eth)',
    pitch: 'How a disputed market outcome or oracle answer can be escalated to a jury, and how an AI oracle can speed up the uncontested ones.',
    link: 'https://docs.kleros.io/products/reality',
    linkText: 'How oracle disputes are resolved',
    owner: 'Web3 Integrations',
    card: { label: 'Prediction Market Resolution', title: 'Prediction Markets', sub: 'Fast, disputable market resolution',
      icon: '<path d="M3 20h18"/><path d="m4 16 5-5 4 3 7-8"/><path d="M15 6h5v5"/>' },
    keywords: ['prediction', 'polymarket', 'seer', 'omen', 'oracle', 'oracles', 'reality.eth', 'forecast', 'betting',
      'futarchy', 'uma', 'chainlink', 'azuro', 'limitless', 'myriad', 'kalshi', 'manifold', 'market resolution', 'resolution source',
      'hedgehog', 'zeitgeist', 'opinion labs', 'truemarkets', 'drift', 'sports', 'bet']
  },
  {
    id: 'enterprise',
    focus: true,
    showcase: true,
    label: 'Enterprise & Customer Disputes',
    short: 'Enterprise',
    tagline: 'Chargebacks, claims and support escalations, decided by independent jurors',
    product: 'Kleros Enterprise',
    pitch: 'How chargebacks, insurance claims and support escalations can go to an independent jury instead of internal review or a court.',
    link: 'https://docs.kleros.io/enterprise/use-cases',
    linkText: 'Enterprise use cases',
    owner: 'Enterprise Sales',
    card: { label: 'Enterprise & Customer Disputes', title: 'Enterprise', sub: 'Chargebacks, claims, support',
      icon: '<path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6M4 21h16"/>' },
    keywords: ['fintech', 'payment', 'payments', 'exchange', 'cex', 'bank', 'neobank', 'card', 'remittance',
      'e-commerce', 'ecommerce', 'marketplace', 'customer', 'support ticket', 'helpdesk', 'insurance', 'insurtech', 'claims', 'chargeback',
      'fraud', 'lemon', 'binance', 'coinbase', 'kraken', 'okx', 'bybit', 'stripe', 'visa', 'mastercard', 'enterprise', 'saas', 'telecom', 'airline', 'travel',
      'insurer', 'metlife', 'complaint', 'complaints', 'refund', 'refunds']
  },
  {
    id: 'defi',
    focus: true,
    label: 'DeFi Curation',
    short: 'DeFi curation',
    tagline: 'Challengeable token lists, address tags and registries',
    product: 'Kleros Scout & Curate',
    pitch: 'Challengeable registries for token lists, address tags and contract labels, kept honest by jurors. The same registries can back agent reputation claims.',
    link: 'https://docs.kleros.io/products/scout',
    linkText: 'How Kleros Scout works',
    owner: 'Web3 Integrations',
    card: { label: 'DeFi Curation & Token Lists', title: 'DeFi Curation', sub: 'Token lists, address tags, registries',
      icon: '<path d="M12 3 4 7v5c0 5 3.5 8 8 9 4.5-1 8-4 8-9V7z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>' },
    keywords: ['defi', 'dex', 'swap', 'lending', 'yield', 'vault', 'stablecoin', 'amm', 'perp', 'uniswap', 'aave',
      'curve', 'compound', 'lido', 'token list', 'tokenlist', 'curation', 'curate', 'scout', 'registry', 'address tag',
      'labels', 'wallet', 'explorer', 'registries', 'token metadata', 'snap', 'metamask', 'rabby', 'etherscan', 'blockscout', 'blockaid', 'security', 'scam',
      'restak', 'eigen', 'bridge', 'liquidity', 'aggregator']
  },
  // ---- Other Kleros tracks (each gets its own pipeline, so little lands in "Other") ----
  {
    id: 'identity',
    label: 'Proof of Humanity',
    short: 'Identity & PoH',
    product: 'Proof of Humanity v2',
    pitch: 'How a Sybil-resistant registry of humans supports one-person-one-vote, quadratic funding and bot-resistant communities.',
    link: 'https://docs.kleros.io/products/proof-of-humanity',
    linkText: 'How Proof of Humanity works',
    owner: 'PoH Team',
    keywords: ['identity', 'sybil', 'did', 'kyc', 'humanity', 'personhood', 'worldcoin', 'world id', 'passport',
      'airdrop', 'ubi', 'reputation', 'attestation', 'eas', 'zk', 'zupass', 'farcaster', 'lens', 'social', 'soulbound',
      'unique human', 'proof of personhood']
  },
  {
    id: 'dao',
    label: 'DAOs & Governance',
    short: 'DAOs & governance',
    product: 'Governor, SafeSnap, Foresight (futarchy)',
    pitch: 'How Snapshot votes can be executed onchain with a challenge period, and how governance disputes get a neutral ruling.',
    link: 'https://docs.kleros.io/products/governor',
    linkText: 'How Kleros Governor works',
    owner: 'Web3 Integrations',
    keywords: ['dao', 'governance', 'treasury', 'grant', 'grants', 'snapshot', 'multisig', 'gitcoin', 'safe',
      'public goods', 'delegate', 'voting', 'ens', 'optimism', 'collective', 'tally', 'aragon', 'zodiac', 'futarchy', 'metadao']
  },
  {
    id: 'legal',
    label: 'Legal, Arbitration & Government',
    short: 'Legal & government',
    product: 'Hybrid Med-Arb, Arbitration, Consumer Ombudsman',
    pitch: 'How online arbitration and mediation can work for law firms, mediators, courts and public bodies, including court and municipal pilots.',
    link: 'https://docs.kleros.io/enterprise/legal',
    linkText: 'Kleros legal framework',
    owner: 'Enterprise Sales',
    keywords: ['law', 'legal', 'lawyer', 'attorney', 'advocate', 'arbitration', 'arbitrator', 'mediation', 'mediator', 'justice',
      'government', 'public sector', 'policy', 'regulat', 'compliance', 'odr', 'judge', 'judiciary', 'ministry',
      'ombudsman', 'municipal', 'legaltech', 'wipo', 'intellectual property', 'copyright', 'trademark', 'patent']
  },
  {
    id: 'commerce',
    label: 'Commerce & P2P',
    short: 'Commerce & P2P',
    product: 'Commerce court, Lockler',
    pitch: 'How marketplace, freelance, bounty and P2P disputes can get a neutral ruling, for human and agent buyers alike.',
    link: 'https://docs.kleros.io/products/overview',
    linkText: 'Kleros products',
    owner: 'Web3 Integrations',
    keywords: ['p2p', 'peer-to-peer', 'freelance', 'freelancer', 'otc', 'nft', 'rwa', 'real estate', 'supply chain',
      'ticketing', 'bounty', 'bounties', 'merchant', 'gig', 'service marketplace']
  },
  {
    id: 'infra',
    label: 'Cross-chain & Infrastructure',
    short: 'Infrastructure',
    product: 'Vea bridge, Kleros Court V2 on Arbitrum',
    pitch: 'Cross-chain messaging for arbitrable apps and the base court any protocol can plug into.',
    link: 'https://docs.kleros.io/developers/overview',
    linkText: 'Build with Kleros',
    owner: 'Web3 Integrations',
    keywords: ['bridge', 'cross-chain', 'crosschain', 'interop', 'rollup', 'l2', 'layer 2', 'arbitrum', 'optimism', 'zksync',
      'starknet', 'polygon', 'gnosis', 'chain abstraction', 'rpc', 'infra', 'infrastructure', 'sdk', 'messaging', 'appchain']
  },
  {
    id: 'research',
    label: 'Research & Education',
    short: 'Research & education',
    product: 'Kleros R&D Fellowship, research grants',
    pitch: 'Game theory, mechanism design and decentralized justice research, with fellowships and academic partnerships.',
    link: 'https://docs.kleros.io/research/overview',
    linkText: 'Kleros research',
    owner: 'Research',
    keywords: ['research', 'researcher', 'phd', 'professor', 'academic', 'thesis', 'paper', 'mechanism design', 'game theory',
      'economics', 'social choice', 'fellowship', 'lab', 'institute', 'journal', 'teaching', 'course']
  },
  {
    id: 'community',
    label: 'Jurors & Community',
    short: 'Jurors & community',
    product: 'Become a Juror or Curator',
    pitch: 'How jurors are drawn at random, review evidence and vote, and why the Schelling point keeps rulings honest.',
    link: 'https://docs.kleros.io/concepts/dispute-resolution',
    linkText: 'How Kleros dispute resolution works',
    owner: 'Community',
    keywords: ['student', 'university', 'college', 'community', 'ambassador', 'juror', 'curator', 'creator', 'content',
      'kol', 'influencer', 'media', 'journalist', 'hacker', 'hackathon', 'pnk']
  }
];

// Keywords are matched against company + free text. Avoid everyday words ("chain" matches "blockchain",
// "model", "support", "dispute", "protocol"): they pull visitors into the wrong pipeline.

// Local to this edition: companies and campuses visitors in this city mention. A conference in editions/<id>/ sets its
// own in config.js (localKeywords); these are Devcon's, used when config.js has none.
var LOCAL_KEYWORDS = (typeof KLEROS_BOOTH_CONFIG !== 'undefined' && KLEROS_BOOTH_CONFIG.localKeywords) || {
  enterprise: ['wazirx', 'coindcx', 'coinswitch', 'mudrex', 'razorpay', 'paytm', 'phonepe', 'upi'],
  community: ['iit']
};
(function () {
  for (var id in LOCAL_KEYWORDS) {
    if (!LOCAL_KEYWORDS.hasOwnProperty(id)) continue;
    for (var i = 0; i < KLEROS_USE_CASES.length; i++) {
      var uc = KLEROS_USE_CASES[i];
      if (uc.id !== id) continue;
      for (var j = 0; j < LOCAL_KEYWORDS[id].length; j++) {
        if (uc.keywords.indexOf(LOCAL_KEYWORDS[id][j]) < 0) uc.keywords.push(LOCAL_KEYWORDS[id][j]);
      }
    }
  }
})();

// Visitor-facing interest options on the form map 1:1 to use case ids.
// Labels used by a focus use case's `card` are shown as large cards, the rest as small chips.
var INTEREST_TO_USE_CASE = {
  'Disputes for AI Agents': 'ai',
  'Prediction Market Resolution': 'prediction',
  'Enterprise & Customer Disputes': 'enterprise',
  'DeFi Curation & Token Lists': 'defi',
  'Running an AI Juror Agent': 'ai',
  'Becoming a Juror': 'community',
  'Legal & Arbitration': 'legal',
  'DAOs & Governance': 'dao',
  'Proof of Humanity': 'identity',
  'Research & Academia': 'research'
};

// Labels are matched ignoring case, so rows saved before a wording change still route the same way.
function interestId_(label) {
  if (INTEREST_TO_USE_CASE.hasOwnProperty(label)) return INTEREST_TO_USE_CASE[label];
  var l = String(label).toLowerCase();
  for (var k in INTEREST_TO_USE_CASE) if (INTEREST_TO_USE_CASE.hasOwnProperty(k) && k.toLowerCase() === l) return INTEREST_TO_USE_CASE[k];
  return null;
}

// The role question, in form order. Students pick "I'm a Student" instead and are stored as 'Student'.
var ROLE_OPTIONS = [
  'Founder / Co-founder',
  'Executive (C-Level, VP, Head)',
  'Engineer / Developer',
  'Product Manager',
  'Business Development / Partnerships',
  'Marketing / Community',
  'Designer',
  'Researcher / Academic',
  'Legal / Compliance',
  'Investor / VC',
  'Government / Public Sector',
  'Other'
];
var TEAM_SIZES = ['Just Me', '2–10', '11+'];

// How much a role tends to drive an integration decision (0 to 3).
var POSITION_WEIGHT = {
  'Founder / Co-founder': 3,
  'Executive (C-Level, VP, Head)': 3,
  'Business Development / Partnerships': 2,
  'Product Manager': 2,
  'Engineer / Developer': 2,
  'Legal / Compliance': 2,
  'Investor / VC': 2,
  'Government / Public Sector': 2,
  'Researcher / Academic': 1,
  'Marketing / Community': 1,
  'Designer': 1,
  'Other': 1,
  'Student': 0,
  // Rows saved before the role question changed.
  'Founder / C-level': 3
};

// Seniority the visitor picked on older forms (0 to 3). Combined with the role weight into "decision power".
var SENIORITY_WEIGHT = {
  'Founder / C-suite': 3,
  'VP / Head / Director': 3,
  'Manager / Team lead': 2,
  'Individual contributor': 1,
  'Student / Early career': 0,
  'Other': 1
};

// Decision power 0 to 3 mapped to the level shown in the database.
var LEVELS = ['Community', 'Practitioner', 'Influencer', 'Decision-maker'];

// The final screen: how the visitor's role reads in a sentence, and a role-specific next read.
var ROLE_NOUN = {
  'Founder / Co-founder': 'a founder', 'Executive (C-Level, VP, Head)': 'an executive', 'Engineer / Developer': 'a developer',
  'Product Manager': 'a product manager', 'Business Development / Partnerships': 'a partnerships lead',
  'Marketing / Community': 'a marketing and community lead', 'Designer': 'a designer', 'Researcher / Academic': 'a researcher',
  'Legal / Compliance': 'a legal and compliance lead', 'Investor / VC': 'an investor',
  'Government / Public Sector': 'someone in the public sector', 'Other': '', 'Student': 'a student',
  'Founder / C-level': 'a founder'
};
var ROLE_TIP_DEFAULT = {
  kicker: 'Join the community', title: 'See how Kleros decides cases', text: 'How jurors are drawn, review evidence and vote, and where to say hi.',
  link: 'https://docs.kleros.io/concepts/dispute-resolution', go: 'How it works', alt: { link: 'https://t.me/kleros', go: 'Say hi on Telegram' }
};
var ROLE_TIP = (function () {
  var docs = 'https://docs.kleros.io';
  var build = { kicker: 'For builders', title: 'Build with Kleros', text: 'Integration guides, contracts and examples for adding a dispute route to your product.', link: docs + '/developers/overview', go: 'Developer docs' };
  var talk = { kicker: 'For founders and partnerships', title: 'Talk integrations with the team', text: 'The Kleros team is at the booth all Devcon. Ask for a walkthrough of how teams plug Kleros into their product.', link: docs + '/products/overview', go: 'All Kleros products' };
  var legal = { kicker: 'For legal teams', title: 'How Kleros rulings hold up', text: 'The legal framework behind Kleros arbitration and how it fits with existing law.', link: docs + '/enterprise/legal', go: 'Legal framework' };
  return {
    'Founder / Co-founder': talk,
    'Executive (C-Level, VP, Head)': talk,
    'Engineer / Developer': build,
    'Product Manager': { kicker: 'For product teams', title: 'See it in a real flow', text: 'Use cases from chargebacks and claims to marketplace disputes, decided end to end by independent jurors.', link: docs + '/enterprise/use-cases', go: 'Enterprise use cases' },
    'Business Development / Partnerships': talk,
    'Marketing / Community': ROLE_TIP_DEFAULT,
    'Designer': ROLE_TIP_DEFAULT,
    'Researcher / Academic': { kicker: 'For researchers', title: 'Kleros research', text: 'Game theory, mechanism design and decentralized justice, with fellowships and academic partnerships.', link: docs + '/research/overview', go: 'Kleros research' },
    'Legal / Compliance': legal,
    'Investor / VC': { kicker: 'For investors', title: 'Where Kleros is focused', text: 'Dispute resolution for AI agents, prediction markets and enterprise: the products and how they fit together.', link: docs + '/products/overview', go: 'Kleros products' },
    'Government / Public Sector': { kicker: 'For the public sector', title: 'Online dispute resolution', text: 'How public bodies and courts can use Kleros for faster, transparent dispute resolution.', link: docs + '/enterprise/legal', go: 'Legal framework' },
    'Other': ROLE_TIP_DEFAULT,
    'Student': ROLE_TIP_DEFAULT,
    'Founder / C-level': talk
  };
})();

function hasTeam_(teamSize) {
  return /^(2\s*[–-]\s*10|11\+)$/.test(String(teamSize || '').trim());
}

function decisionPower_(position, seniority, teamSize) {
  var pw = POSITION_WEIGHT.hasOwnProperty(position) ? POSITION_WEIGHT[position] : 1;
  if (SENIORITY_WEIGHT.hasOwnProperty(seniority)) {
    // Seniority counts double: a Head of Marketing outranks a junior BD hire.
    return Math.round((SENIORITY_WEIGHT[seniority] * 2 + pw) / 3);
  }
  // A founder without a team is a solo builder.
  if (position === 'Founder / Co-founder' || position === 'Founder / C-level') return hasTeam_(teamSize) ? 3 : 2;
  return pw;
}

// Role-specific follow-up, appended to the use case.
function nextStepFor_(position, useCase, wantsCall, aiJuror) {
  if (aiJuror && useCase.id === 'ai') {
    return 'Invite to the AI juror operators Telegram group and share the Agentic Court docs';
  }
  if (useCase.id === 'community') {
    return 'Send juror onboarding guide (docs.kleros.io) and invite to t.me/kleros';
  }
  if (wantsCall) return 'Asked for a call: book within 48h on ' + useCase.label;
  switch (position) {
    case 'Engineer / Developer':
      return 'Send integration docs (docs.kleros.io) for ' + useCase.product + ', offer a dev call';
    case 'Founder / Co-founder':
    case 'Executive (C-Level, VP, Head)':
    case 'Founder / C-level':
    case 'Business Development / Partnerships':
    case 'Government / Public Sector':
      return 'Book a partnership call on ' + useCase.label;
    case 'Product Manager':
      return 'Share ' + useCase.product + ' case study, propose product walkthrough';
    case 'Legal / Compliance':
      return 'Share enforceability material (Med-Arb MSA, court rulings), book call';
    case 'Investor / VC':
      return 'Connect with founders, share portfolio-fit angle: ' + useCase.label;
    case 'Researcher / Academic':
      return 'Share Kleros research (game theory, dispute kits), invite to research calls';
    case 'Student':
      return 'Invite to juror onboarding and community calls';
    default:
      return 'Send intro email on ' + useCase.label;
  }
}

function escapeRegex_(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function keywordHits_(text, keywords) {
  var hits = [];
  for (var i = 0; i < keywords.length; i++) {
    var k = keywords[i];
    // Short keywords ("ai", "dao", "zk") need word boundaries so "rain" or "shadow" don't match.
    var re = k.length <= 4
      ? new RegExp('(^|[^a-z0-9])' + escapeRegex_(k) + '($|[^a-z0-9])')
      : new RegExp(escapeRegex_(k));
    if (re.test(text)) hits.push(k);
  }
  return hits;
}

function useCaseById(id) {
  for (var i = 0; i < KLEROS_USE_CASES.length; i++) if (KLEROS_USE_CASES[i].id === id) return KLEROS_USE_CASES[i];
  return null;
}

/**
 * lead: { company, position, teamSize, student, email, url, focus, interests: [labels] | "a, b", building, wantsCall }
 *   (older rows may also carry seniority, otherInterest, klerosUse)
 * returns { primary, primaryId, secondary, pipeline, level, levelRank, fitScore, priority, priorityRank, product, pitch, link,
 *   owner, nextStep, reasons, workDomain, student, version }
 */
function matchLead(lead) {
  var interests = lead.interests || [];
  if (typeof interests === 'string') {
    interests = interests ? interests.split(/\s*[,;]\s*/) : [];
  }
  var wantsCall = lead.wantsCall === true || lead.wantsCall === 'Yes';
  var student = lead.student === true || lead.student === 'Yes' || lead.position === 'Student';
  var aiJuror = false;
  var text = [lead.company, lead.building, lead.otherInterest, lead.klerosUse].join(' ').toLowerCase();
  // With a main focus, the focus pick counts double the "also into" ones. Older rows: every pick counts the same.
  var focusId = lead.focus ? interestId_(lead.focus) : null;
  var picked = {};
  for (var i = 0; i < interests.length; i++) {
    var id = interestId_(interests[i]);
    if (id) picked[id] = Math.max(picked[id] || 0, lead.focus ? 2 : 4);
    if (String(interests[i]).toLowerCase() === 'running an ai juror agent') aiJuror = true;
  }
  if (focusId) picked[focusId] = 4;

  var ranked = [];
  var reasons = {};
  for (var j = 0; j < KLEROS_USE_CASES.length; j++) {
    var uc = KLEROS_USE_CASES[j];
    var score = 0;
    var why = [];
    if (picked[uc.id]) { score += picked[uc.id]; why.push('picked interest'); }
    var hits = keywordHits_(text, uc.keywords);
    if (hits.length) { score += Math.min(hits.length, 3) * 2; why.push('mentions ' + hits.slice(0, 3).join(', ')); }
    if (uc.id === 'community' && (student || lead.position === 'Marketing / Community')) { score += 2; why.push('role'); }
    if (uc.id === 'legal' && (lead.position === 'Legal / Compliance' || lead.position === 'Government / Public Sector')) { score += 3; why.push('role'); }
    if (uc.id === 'research' && lead.position === 'Researcher / Academic') { score += 2; why.push('role'); }
    // Pipeline focus wins ties and gets a small nudge whenever there is any signal for it.
    if (uc.focus && score > 0) score += 1;
    ranked.push({ uc: uc, score: score, order: j });
    reasons[uc.id] = why;
  }
  ranked.sort(function (a, b) { return b.score - a.score || a.order - b.order; });

  // Nothing to go on: route by role, default to the juror/community track.
  var top = ranked[0];
  if (top.score === 0) {
    var fallbackId = { 'Legal / Compliance': 'legal', 'Government / Public Sector': 'legal', 'Researcher / Academic': 'research' }[lead.position] || 'community';
    for (var k = 0; k < ranked.length; k++) if (ranked[k].uc.id === fallbackId) top = ranked[k];
    reasons[top.uc.id] = ['no signal, routed by role'];
  }
  var second = null;
  for (var m = 0; m < ranked.length; m++) {
    if (ranked[m] !== top && ranked[m].score > 0) { second = ranked[m]; break; }
  }

  var roleWeight = student ? 0 : decisionPower_(lead.position, lead.seniority, lead.teamSize);
  var domain = workDomain(lead.email, lead.url);
  var longText = String(lead.building || '').trim().length >= 40;
  // 0 to 100: topic fit (max ~10), decision power (max 3), a work domain, a detailed answer and asking for a call.
  var fitScore = Math.round(Math.min(100, (Math.min(top.score, 10) / 10) * 50 + (roleWeight / 3) * 25 +
    (domain ? 15 : 0) + (longText ? 5 : 0) + (wantsCall ? 10 : 0)));
  var s = top.score;
  var priority = 'Nurture';
  if (student) {
    fitScore = Math.min(fitScore, 30);
    if (wantsCall) priority = 'Warm';
  } else if (top.uc.focus && (wantsCall || (s >= 5 && roleWeight >= 3) || (s >= 7 && roleWeight >= 2) || (domain && s >= 5 && roleWeight >= 2))) {
    priority = 'Hot';
  } else if (s >= 4 || roleWeight >= 2 || wantsCall || domain) {
    priority = 'Warm';
  }

  var why = reasons[top.uc.id].slice();
  if (wantsCall) why.push('asked for a call');
  if (aiJuror) why.push('wants to run an AI juror');
  if (domain) why.push('work domain ' + domain);
  if (longText) why.push('detailed answer');
  if (student) why.push('student');

  return {
    primary: top.uc.label,
    primaryId: top.uc.id,
    secondary: second ? second.uc.label : '',
    pipeline: top.score === 0 ? 'Other' : top.uc.short,
    level: LEVELS[roleWeight],
    levelRank: 4 - roleWeight,  // 1 = Decision-maker ... 4 = Community, for sorting
    fitScore: fitScore,
    priority: priority,
    priorityRank: { Hot: 1, Warm: 2, Nurture: 3 }[priority],
    product: top.uc.product,
    pitch: top.uc.pitch,
    link: top.uc.link,
    owner: student ? 'Community' : top.uc.owner,
    nextStep: student ? 'Invite to juror onboarding and community calls' : nextStepFor_(lead.position, top.uc, wantsCall, aiJuror),
    reasons: why.join('; '),
    workDomain: domain,
    student: student,
    version: MATCHING_VERSION
  };
}

// ---- Form rules, shared by the pages and the backend ----

// Endings that are typos of .com, and endings that can never receive email.
var EMAIL_TLD_TYPOS = ['con', 'cmo', 'comt', 'clm', 'ocm', 'vom', 'xom', 'coom', 'comm'];
var EMAIL_DEAD_TLDS = ['example', 'test', 'invalid', 'localhost', 'local', 'lan', 'internal', 'sentinel', 'home', 'corp'];
// Typo targets for "Did you mean". Short names (me.com, aol.com) are left out: too close to real company domains.
var COMMON_EMAIL_DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'yahoo.co.in', 'rediffmail.com',
  'protonmail.com', 'proton.me', 'googlemail.com', 'ymail.com', 'mail.com', 'zoho.com', 'yandex.com', 'protonmail.ch',
  'yahoo.co.uk', 'yahoo.co.jp'];
var FREE_EMAIL_DOMAINS = ['gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.in', 'ymail.com', 'hotmail.com', 'outlook.com',
  'live.com', 'msn.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'proton.me', 'protonmail.com', 'protonmail.ch', 'pm.me',
  'gmx.com', 'gmx.de', 'mail.com', 'yandex.com', 'yandex.ru', 'zoho.com', 'qq.com', '163.com', '126.com', 'rediffmail.com',
  'tutanota.com', 'tuta.io', 'hey.com', 'fastmail.com', 'duck.com', 'mail.ru'];
// Hosts that say nothing about where someone works.
var PROFILE_HOSTS = ['linkedin.com', 'x.com', 'twitter.com', 'github.com', 't.me', 'medium.com', 'substack.com', 'notion.site', 'linktr.ee'];
var PLACEHOLDER_HANDLES = ['na', 'none', 'nil', 'null', 'no', 'n/a'];
var PLACEHOLDER_COMPANIES = ['independent', 'none', 'n/a', 'na', '-', 'self', 'self-employed', 'freelance', 'freelancer',
  'nothing', 'no', 'student', 'test', 'personal', 'private', 'unemployed'];

// [local part, lowercase domain], or null when the address doesn't look like one.
function emailParts_(e) {
  e = String(e == null ? '' : e).trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return null;
  var at = e.lastIndexOf('@');
  return [e.slice(0, at), e.slice(at + 1).toLowerCase()];
}

// '' when fine, else 'format', 'tld' (a typo of .com) or 'domain' (can't receive email).
function emailProblem(e) {
  var p = emailParts_(e);
  if (!p) return 'format';
  var tld = p[1].slice(p[1].lastIndexOf('.') + 1);
  if (EMAIL_TLD_TYPOS.indexOf(tld) >= 0) return 'tld';
  if (EMAIL_DEAD_TLDS.indexOf(tld) >= 0) return 'domain';
  return '';
}

function editDistance_(a, b) {
  var prev = [], cur, i, j;
  for (j = 0; j <= b.length; j++) prev[j] = j;
  for (i = 1; i <= a.length; i++) {
    cur = [i];
    for (j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

// The corrected address for "Did you mean ...?", or '' when there is nothing to suggest.
function emailSuggest(e) {
  var p = emailParts_(e);
  if (!p) return '';
  var domain = p[1], dot = domain.lastIndexOf('.');
  var fixed = EMAIL_TLD_TYPOS.indexOf(domain.slice(dot + 1)) >= 0 ? domain.slice(0, dot) + '.com' : domain;
  if (COMMON_EMAIL_DOMAINS.indexOf(fixed) < 0) {
    var best = '', bestD = fixed.length <= 8 ? 2 : 3;
    for (var i = 0; i < COMMON_EMAIL_DOMAINS.length; i++) {
      var d = editDistance_(fixed, COMMON_EMAIL_DOMAINS[i]);
      if (d < bestD) { best = COMMON_EMAIL_DOMAINS[i]; bestD = d; }
    }
    if (best) fixed = best;
  }
  return fixed === domain ? '' : p[0] + '@' + fixed;
}

// One form per mailbox, for duplicate checks: typo fixed, +tags dropped, gmail dots dropped.
function normEmail(e) {
  var p = emailParts_(emailSuggest(e) || e);
  if (!p) return '';
  var local = p[0].toLowerCase().replace(/\+.*$/, ''), domain = p[1];
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (domain === 'gmail.com') local = local.replace(/\./g, '');
  return local ? local + '@' + domain : '';
}

function isPlaceholder_(v) {
  return PLACEHOLDER_HANDLES.indexOf(String(v).toLowerCase().replace(/^@+/, '')) >= 0;
}

// X handle without @, '' when empty (or "none"), null when it isn't a handle.
function xHandle(v) {
  v = String(v == null ? '' : v).trim();
  if (!v || isPlaceholder_(v)) return '';
  var h = v.replace(/^(https?:\/\/)?(www\.|mobile\.)?(x|twitter)\.com\//i, '').replace(/^@+/, '').replace(/[\/?#].*$/, '');
  return /^[A-Za-z0-9_]{1,15}$/.test(h) && !isPlaceholder_(h) ? h : null;
}

// LinkedIn profile slug, '' when empty (or "none"), null for company pages and anything else that isn't a profile.
function linkedinSlug(v) {
  v = String(v == null ? '' : v).trim();
  if (!v || isPlaceholder_(v)) return '';
  var m = /(?:^|\/)in\/([^\/?#\s]+)/i.exec(v), s;
  if (m) s = m[1];
  else if (/linkedin\.|:\/\//i.test(v)) return null;
  else s = v.replace(/^@+/, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
  s = s.replace(/[^\x00-\x7f]+/g, encodeURIComponent);
  return /^[A-Za-z0-9_%-]{3,100}$/.test(s) ? s : null;
}

function linkedinUrl(slug) {
  return slug ? 'https://www.linkedin.com/in/' + slug : '';
}

// '' when fine, 'short' (2 characters or less) or 'placeholder' ("Independent", "N/A", ...).
function companyProblem(v) {
  v = String(v == null ? '' : v).trim().replace(/\s+/g, ' ');
  if (v.replace(/[\s!-\/:-@\[-\x60{-~]/g, '').length <= 2) return 'short';
  var key = v.toLowerCase().replace(/^[.,;:!?'"()]+|[.,;:!?'"()]+$/g, '').replace(/ /g, '-');
  return PLACEHOLDER_COMPANIES.indexOf(key) >= 0 ? 'placeholder' : '';
}

function isFreeEmailDomain_(d) {
  return FREE_EMAIL_DOMAINS.indexOf(d) >= 0 ||
    /^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|aol|gmx|yandex|protonmail|rediffmail)(\.[a-z]{2,3}){1,2}$/.test(d);
}

function urlHost_(url) {
  var h = String(url == null ? '' : url).trim().toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/[\/?#].*$/, '').replace(/^.*@/, '').replace(/:\d*$/, '').replace(/^www\./, '');
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(h)) return '';
  return EMAIL_DEAD_TLDS.indexOf(h.slice(h.lastIndexOf('.') + 1)) >= 0 ? '' : h;
}

// The domain of where someone works: a non-free email domain, else their website's host, else ''.
function workDomain(email, url) {
  var n = normEmail(email);
  if (n && emailProblem(n) === '') {
    var d = n.slice(n.indexOf('@') + 1);
    if (!isFreeEmailDomain_(d)) return d;
  }
  var h = urlHost_(url);
  for (var i = 0; i < PROFILE_HOSTS.length; i++) {
    var p = PROFILE_HOSTS[i];
    if (h === p || h.slice(-p.length - 1) === '.' + p) return '';
  }
  return h;
}

function plainKey_(s) {
  s = String(s == null ? '' : s).toLowerCase();
  if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return s.replace(/[^a-z0-9]/g, '');
}

// '<name>|<org>' for spotting the same person under a new email, or '' when too thin to compare.
function nameKey(name, org) {
  var words = String(name == null ? '' : name).trim().split(/\s+/), real = 0;
  for (var i = 0; i < words.length; i++) if (plainKey_(words[i])) real++;
  var n = plainKey_(name), o = plainKey_(org);
  if (real < 2 || n.length < 4 || !o || companyProblem(org) !== '') return '';
  return n + '|' + o;
}

function identityKeys(lead) {
  var student = lead.student === true || lead.student === 'Yes';
  var e = normEmail(lead.email), x = xHandle(lead.x), l = linkedinSlug(lead.linkedin);
  var n = nameKey(lead.name, student ? (lead.university || lead.company) : lead.company);
  var keys = [];
  if (e) keys.push('e:' + e);
  if (x) keys.push('x:' + x.toLowerCase());
  if (l) keys.push('l:' + l.toLowerCase());
  if (n) keys.push('n:' + n);
  return keys;
}

// ---- Merch ----
var MERCH_STEPS = ['checkin', 'telegram', 'x', 'linkedin', 'quiz', 'connect'];

// done: { checkin, telegram, x, linkedin, quiz, connect } -> 1-based index of the highest tier reached, 0 for none.
function merchTier(done, tiers) {
  done = done || {};
  var n = 0;
  for (var i = 0; i < (tiers || []).length; i++) {
    var needs = tiers[i].needs || [], ok = true;
    for (var j = 0; j < needs.length; j++) if (!done[needs[j]]) ok = false;
    if (ok) n = i + 1;
  }
  return n;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    MATCHING_VERSION: MATCHING_VERSION, KLEROS_USE_CASES: KLEROS_USE_CASES, LOCAL_KEYWORDS: LOCAL_KEYWORDS,
    INTEREST_TO_USE_CASE: INTEREST_TO_USE_CASE, interestId_: interestId_, ROLE_OPTIONS: ROLE_OPTIONS, TEAM_SIZES: TEAM_SIZES,
    POSITION_WEIGHT: POSITION_WEIGHT, SENIORITY_WEIGHT: SENIORITY_WEIGHT, LEVELS: LEVELS,
    ROLE_NOUN: ROLE_NOUN, ROLE_TIP: ROLE_TIP, ROLE_TIP_DEFAULT: ROLE_TIP_DEFAULT,
    decisionPower_: decisionPower_, nextStepFor_: nextStepFor_, useCaseById: useCaseById, matchLead: matchLead,
    COMMON_EMAIL_DOMAINS: COMMON_EMAIL_DOMAINS, FREE_EMAIL_DOMAINS: FREE_EMAIL_DOMAINS,
    emailProblem: emailProblem, emailSuggest: emailSuggest, normEmail: normEmail,
    xHandle: xHandle, linkedinSlug: linkedinSlug, linkedinUrl: linkedinUrl, companyProblem: companyProblem,
    workDomain: workDomain, nameKey: nameKey, identityKeys: identityKeys,
    MERCH_STEPS: MERCH_STEPS, merchTier: merchTier
  };
}
