// GENERATED from site/docs-packs.js by scripts/apps-script-bundle.sh. Do not edit; edit site/docs-packs.js and rerun.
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
