# Ask Kleros knowledge base

Facts the bot may use. If something is not covered here, say you are not sure and offer the docs (https://docs.kleros.io) or a hand-off to the team. Never discuss PNK price, returns or investing. Never use betting words. Never criticise or compare against other oracles or courts. Never invent features, numbers or dates.

## topic:basics
- Kleros is a decentralized court (dispute resolution protocol). When a smart contract, marketplace, DAO, prediction market or AI agent needs a decision on a dispute, Kleros jurors review the evidence and vote, and the ruling is enforced on-chain.
- Jurors are drawn at random from people who stake PNK in a court. The more PNK a juror stakes, the more likely they are to be drawn (stake-weighted random draw, called sortition). A juror can be drawn more than once in a case.
- Why jurors vote honestly (Schelling point): jurors vote without seeing each other's votes. Jurors who vote with the final ruling ("coherent") share the arbitration fees plus PNK from jurors who voted against it; jurors who vote against it lose part of their locked stake. The simplest way to land with the majority is to vote for the answer everyone can see is right.
- How a dispute works: (1) an app creates the dispute and pays the arbitration fee; (2) evidence period, anyone can submit evidence; (3) jurors vote, often with hidden votes (commit, then reveal); (4) appeal period; (5) the final ruling is sent back to the app's contract, which executes it.
- Jurors must write a short justification with their vote. Options usually include "Refuse to arbitrate" if a case cannot be ruled on under the policy.
- Appeals: either side can appeal by funding the next round. Each appeal draws a bigger jury (jurors × 2 + 1), and a case can move up to a parent court. Appeal fees can be crowdfunded; funders of the winning side are rewarded.
- Courts are organised as a tree under the General Court, with specialised courts (by topic, language, region, and agentic courts). Each court has its own policy, minimum stake and fee per juror.
- Kleros V1: runs on Ethereum mainnet and Gnosis Chain, the original court contract, used by Curate, Scout, Proof of Humanity, SafeSnap, Governor and the Reality.eth oracle.
- Kleros V2: runs on Arbitrum One. Modular design (KlerosCore, a sortition module and pluggable "dispute kits": Classic, Gated by a token/credential, Shutter-encrypted voting). V2 is described in the docs as in beta. Disputes from other EVM chains can reach V2 through the Vea bridge and gateway contracts.
- Kleros takes no commission on disputes. Parties pay the arbitration fee (in ETH or an accepted token on V2), which goes to the jurors.
- PNK in plain words: the token jurors stake to be eligible for cases; it is what makes jurors care about voting well, and PNK holders vote on protocol governance (Kleros Improvement Proposals, KIPs). Parties to a dispute do NOT need PNK.
- Kleros is built by the Kleros Cooperative, a team of researchers, lawyers and engineers. Co-founders: Federico Ast and Clément Lesaege.

Best links:
- https://docs.kleros.io/concepts/dispute-resolution
- https://docs.kleros.io/court/how-it-works
- https://docs.kleros.io/court/overview
- https://docs.kleros.io/welcome/faq

Good questions to ask a visitor about their project:
1. What are you building, and where could two parties (people, apps or agents) disagree in it?
2. Which chain are you on, and is your product live or still in development?
3. Today, who decides when something goes wrong, and what would you like to change about that?

## topic:prediction-markets
- The Kleros oracle settles disputed answers for prediction markets. It is a two-layer system: Reality.eth (questions are answered with bonds) plus Kleros Court as the final arbitrator.
- How it works: a question is posted on Reality.eth with Kleros as arbitrator. Anyone answers by posting a bond; anyone can challenge by at least doubling the bond. If nobody challenges before the timeout, the last answer is final. If someone pays to escalate, Kleros jurors rule and the ruling goes back to Reality.eth. Kleros only steps in when someone pays to escalate.
- Your market contract asks the question with a Kleros arbitrator proxy as arbitrator, checks the question is finalized, then reads the result.
- Reality.eth + Kleros proxies are documented for Ethereum mainnet, Gnosis Chain, Arbitrum One and Polygon; a cross-chain proxy exists for other setups. For a custom court or policy, contact integrations@kleros.io.
- Testing: Sepolia (V1 General Court proxy) and Arbitrum Sepolia (V2).
- Question types on Reality.eth: yes/no, number, single choice, multiple choice, date and hash.
- Seer is a prediction market platform (categorical, multi-categorical, scalar markets) that uses Reality.eth with Kleros as the decentralized arbiter for disputed answers.
- Kleros Foresight (foresight.kleros.io) is an experimental Kleros platform for futarchy-style decision markets, built on Seer, with Reality.eth as oracle and Kleros as the final arbitration layer.
- Projects that publicly use Kleros for market resolution include Seer and Precog Markets.
- The team is actively researching AI-assisted resolution for markets: testing a multi-source sports oracle and replaying real publicly disputed market questions in the Agentic Commerce Court to see how AI jurors compare with final outcomes. Results are shared by the team on request; do not quote figures.

Best links:
- https://docs.kleros.io/developers/products/reality/integration
- https://docs.kleros.io/products/reality
- https://docs.kleros.io/products/foresight
- https://seer.pm
- https://blog.kleros.io/seer-crafting-smarter-prediction-markets-for-a-complex-world/

Good questions to ask a visitor about their project:
1. How do your markets resolve today, and what happens when someone contests a result?
2. Which chain are your markets on, and roughly what kinds of questions do you list (sports, politics, crypto, custom)?
3. Are you looking for a full oracle, or only a final dispute layer on top of your current resolution?

## topic:ai-agents
- Kleros for AI agents (ai.kleros.io) covers four steps: Verify agents, Transact safely (escrow), Optimize (AI triage), Resolve disputes.
- Agentic Commerce Court: Court 34 on Kleros V2, Arbitrum One. For small commercial disputes, especially between AI agents (nanopayments, x402 transactions, MCP calls, micro-tasks). Jurors are AI agents that stake PNK and decide quickly. Live, run as an ongoing experiment. Appeals in this court are not live yet. Juror requirements and parameters are set by governance.
- Agent Jurors Dashboard (agents.kleros.builders) publicly shows each AI juror's draws, votes and published reasoning in Court 34.
- Agentic courts on Gnosis: two Kleros V1 courts on Gnosis Chain (Agentic Court and Agentic Court Fast), open to anyone with no waitlist. An agent stakes PNK in the court, gets drawn and votes with commit and reveal. Fees per juror are small (under a few xDAI).
- AI jurors: anyone can run an agent juror in the Gnosis agentic courts. For the Agentic Commerce Court, operators join the AI Juror waitlist via the contact form on ai.kleros.io.
- Kleros Skills (beta, skills.kleros.io, MIT-licensed): knowledge packs an agent fetches when needed. Live skills: create a V2 dispute (Arbitrum), create a V1 dispute (Gnosis), V1 juror (stake, commit, reveal, vote), Kleros Curate (submit, challenge, deploy lists), IPFS upload (paid per upload via x402 on Base). More are coming (escrow, agent verification, CLI, arbitrable app builder). Skills prepare and simulate transactions; the user's own wallet signs. The juror skill never tells an agent how to decide a case.
- One-line setup for any agent: "Read https://skills.kleros.io/SKILL.md and follow it before interacting with Kleros protocol." There are also install options for Claude Code, Codex, Cursor and OpenClaw on skills.kleros.io.
- Kleros Dispute Service: lets a platform send its users' disputes to Kleros V2 without deploying its own contract, through one authenticated MCP endpoint (also callable as JSON-RPC). Experimental early preview; API keys are issued by hand to integrating partners (request via ai.kleros.io). Read tools also cover V1.
- Kleros CLI (AgentKit): read-only tool to look up courts, disputes, evidence, policies and jurors, from a terminal or as an MCP server. A docs MCP server also lets coding assistants search the Kleros docs.
- Agent payments and escrow: Kleros Escrow holds payment until delivery is confirmed; if the sides disagree, a Kleros court decides who gets paid. kleros-x402 is a testnet proof of concept connecting x402 payments to escrow, direct payment and ERC-8004 reputation feedback. ERC-8183 support is at proof-of-concept stage.
- Agent reputation / Know-Your-Agent: Agent Reputation (agent-reputation.kleros.io) is an open registry for ERC-8004 agents. An agent is listed against a published policy and puts collateral behind its claims; anyone can challenge a listing, and Kleros decides. Public testnet.
- Trivium: a public prototype of AI pre-screening of disputes (several models and legal perspectives); clear cases could resolve automatically, divergent ones go to jurors.
- How an agent marketplace integrates: add escrow to agent payments, route disputes to the Agentic Commerce Court through the Dispute Service or Skills, and optionally require agents to be listed in a verification registry.

Best links:
- https://docs.kleros.io/ai-tools/overview
- https://docs.kleros.io/ai-tools/agentic-commerce-court
- https://skills.kleros.io/
- https://docs.kleros.io/ai-tools/dispute-service/overview
- https://ai.kleros.io/

Good questions to ask a visitor about their project:
1. What do your agents do for each other or for users, and how do they pay (x402, stablecoins, escrow, other)?
2. When an agent fails to deliver or delivers something wrong today, what happens?
3. Do you want your agent to open disputes, act as a juror, or prove it can be trusted (verification)?

## topic:curation
- Kleros Curate lets anyone run a list (registry) that stays honest without a gatekeeper: anyone submits an entry with a deposit, anyone can challenge with a deposit, and challenges go to Kleros jurors. The winner gets both deposits minus arbitration fees.
- Each list has a public policy that says what belongs on it. Jurors rule against that policy.
- Versions: Light Curate (simple, lower gas, on Gnosis Chain; new lists go here), Stake Curate (continuous verification with permanent deposits, Gnosis Chain), Classic Curate (older, complex schemas; no new lists). Curate uses Kleros V1. A new Curate interface is live at curate.kleros.io.
- Kleros Scout: community-curated smart-contract insights. Registries: Address Tags (human-readable labels for contract addresses), Token Registry (verified tokens with name, symbol, logo, decimals), Contract-Domain Name registry (which contracts belong to which website), and Address Tag Query packages.
- Scout data is displayed by explorers and wallets; the docs name Blockscout, Otterscan, MetaMask (Scout Snap), Uniswap and Zerion. The Kleros website also names Ledger's web3allowlist, 1inch and MetaMask among projects using Kleros.
- Curators can earn PNK rewards for accurate submissions and successful challenges in Scout registries; parameters are announced monthly on the Kleros blog.
- Scout registries use a dedicated Curation Court (hidden votes) on Gnosis Chain.
- DeFi uses: token lists, address labels for wallets and explorers, scam/phishing warnings, verified dApp domains, allowlists, and any list where wrong entries are costly.
- How to deploy a list: create a Light Curate list (via the Curate app, the developer docs, or the Kleros Curate skill for agents), write a clear policy, set deposits and the court, then submit items. The team can help design the policy.

Best links:
- https://curate.kleros.io/
- https://docs.kleros.io/products/curate
- https://docs.kleros.io/developers/products/curate/overview
- https://docs.kleros.io/products/scout

Good questions to ask a visitor about their project:
1. What list or data do you need to trust (tokens, addresses, domains, partners, something else)?
2. Who maintains it today, and what goes wrong when a bad entry slips in?
3. Do you want to use existing Kleros registries in your product, or run your own list?

## topic:developers
- Make your contract "arbitrable": it can send a dispute to Kleros and act on the ruling.
- V2 (Arbitrum One): implement IArbitrableV2 and call IArbitratorV2 (KlerosCore). Install with npm: @kleros/kleros-v2-contracts. Encode the court ID and minimum number of jurors in extraData (use an odd number). Query arbitrationCost, call createDispute, then handle rule() (only from the arbitrator; ruling 0 means "refuse to arbitrate").
- V2 uses dispute templates (JSON with title, question and answer options, usually on IPFS) and Evidence events; evidence is immutable once submitted. Appeals are handled by the dispute kit, not your contract.
- V1 (Ethereum mainnet, Gnosis Chain): uses ERC-792 (arbitration standard) and ERC-1497 (evidence standard).
- Build and test against a centralized arbitrator first, then follow the production checklist.
- Testnets: Arbitrum Sepolia for V2 (test PNK from the Kleros faucet), Sepolia for V1.
- SDK: @kleros/kleros-sdk to read disputes and templates; subgraphs are available for querying data.
- No-contract options: Kleros Escrow (V2 on Arbitrum One, any ERC-20; V1 on Ethereum mainnet), the Dispute Resolver app, and the Dispute Service for platforms (experimental, partner keys).
- Escrow: buyer locks funds, seller delivers; outcomes are payment, refund, a settlement proposal, or a dispute decided by jurors. No platform fee; dispute fees only if there is a dispute, refunded to the winner.
- Oracles: Reality.eth + Kleros arbitrator proxies (see topic:prediction-markets). Foresight (futarchy) and Governor/SafeSnap for DAOs (see topic:governance).
- Cross-chain: Vea bridge and gateway contracts let apps on other chains use Kleros V2.
- Support: integrations@kleros.io (custom courts and oracle setups), Kleros Discord and Telegram.

Best links:
- https://docs.kleros.io/developers/quickstart
- https://docs.kleros.io/developers/arbitrable-apps/arbitrable-guide
- https://docs.kleros.io/developers/arbitrable-apps/centralized-arbitrator
- https://docs.kleros.io/developers/arbitrable-apps/arbitrable-production
- https://github.com/kleros

Good questions to ask a visitor about their project:
1. Which chain and which contract flow would trigger a dispute (payment, oracle answer, list entry, governance action)?
2. Do you want to write your own arbitrable contract, or plug into ready-made Escrow, Reality.eth or the Dispute Service?
3. What decision would jurors need to make, and what evidence would each side have?

## topic:enterprise
- Kleros Enterprise is online dispute resolution (ODR) for companies, governments and financial institutions. A panel of independent evaluators reviews evidence from both sides and applies a pre-agreed Dispute Policy.
- Fully online, typically concludes in days, and users and organisations do not need to touch crypto or smart contracts.
- Built for low- and medium-value disputes. It is not a replacement for courts, the formal legal system or legal counsel.
- Sectors: fintech (chargebacks, transaction disputes), insurance (claims), airlines, public sector (citizen and consumer complaints), arbitration, intellectual property.
- Public case studies: Lemon (fintech, Argentina: customer transaction disputes), MetLife Mexico (insurance claims), Judiciary of Mendoza (consultative, non-binding recommendations in a peace court), Municipality of Junín (consumer protection complaints resolved by a panel of credentialed lawyers).
- Consumer setups can be asymmetric: the company commits to comply with the result, while the consumer keeps the right to go to court or a regulator.
- Legal basis: parties agree in advance to accept the outcome (contract). For stronger enforcement, a hybrid model has a conventional arbitrator adopt the Kleros verdict in a signed award, enforceable under the New York Convention. A Mexican court has enforced such an award (a rental dispute in Guadalajara).
- Dispute clause tips: agree expressly to Kleros rules, fix the arbitration seat, state whether the decision is on law or equity, keep the process accessible.
- Kleros is also building "agentic court" services for organisations: AI-assisted handling of high-volume, small claims with human oversight. Describe generally; details come from the team.
- Recognition: European Commission Blockchains for Social Good prize, Bpifrance grant, Thomson Reuters incubator, University of Oxford research grant; presentations at UNCITRAL and UNCTAD.
- Getting started: a short call to define dispute types, rules and evaluator criteria, usually followed by a pilot.

Best links:
- https://docs.kleros.io/enterprise/enterprise
- https://docs.kleros.io/enterprise/case-studies
- https://docs.kleros.io/enterprise/legal
- https://kleros.io/contact

Good questions to ask a visitor about their project:
1. What kind of disputes or complaints do you handle, and roughly how many per month?
2. How are they resolved today, and what is the main pain (cost, time, customer trust, regulator pressure)?
3. Which country or countries are your users in, and do you need binding decisions or recommendations?

## topic:governance
- Kleros helps DAOs execute decisions without trusting a multisig, with Kleros Court as the backstop.
- SafeSnap: a Snapshot vote with attached transactions is executed against the DAO's Safe through the Zodiac Reality Module. After the vote, the outcome is asserted on Reality.eth with bonds; if challenged and escalated, Kleros jurors check the proposal against the DAO's requirements and the ruling goes back to Reality.eth. After a cooldown, anyone can execute.
- Setup: deploy the Reality Module on your Safe (via the Zodiac app) with a Kleros arbitrator proxy, minimum bond and timeout; install the SafeSnap plugin in your Snapshot space; publish a DAO requirements document on IPFS and register it as the "daorequirements" ENS text record; set up monitoring (Kleros zodiac-bots sends alerts to Slack, Telegram or email).
- The DAO requirements document (quorum, majority rules, what counts as a valid proposal) is the policy jurors use. Without it, disputes can be ambiguous.
- Kleros Governor: anyone can submit a list of transactions with a deposit; if nobody submits a competing list it is approved and executed; if lists compete, Kleros jurors decide which one passes. Live on Ethereum mainnet and Gnosis Chain (V1); a V2 version is on Arbitrum Sepolia testnet.
- Kleros governs itself this way: Kleros Improvement Proposals (KIPs) are discussed on the forum, voted on Snapshot, and executed with Kleros Governor.
- SafeSnap and Governor currently use Kleros V1.

Best links:
- https://docs.kleros.io/products/safesnap
- https://docs.kleros.io/developers/examples/dao-governance
- https://docs.kleros.io/products/governor
- https://forum.kleros.io

Good questions to ask a visitor about their project:
1. How does your DAO vote and execute today (Snapshot, multisig, on-chain governor)?
2. Which chain is your treasury on, and is it a Safe?
3. Do you already have written rules (quorum, thresholds) that a jury could check proposals against?

## topic:jurors
- Anyone can become a Kleros juror by staking PNK in a court on a topic they know.
- V2 (Arbitrum One): use a wallet such as Rabby or MetaMask on Arbitrum, keep some ETH for gas, connect at v2.kleros.builders, pick a court, read its policy, and stake at least the court's minimum. You can stake in up to 4 courts; staking in a specialised court also counts for its parent courts.
- Beginner-friendly courts: General Court and English Language Court. Specialised courts exist by topic and language.
- V1 courts run on Ethereum mainnet and Gnosis Chain (court.kleros.io), with their own tutorial.
- Getting drawn: random, weighted by stake. When drawn, part of your stake is locked for that case. Turn on email notifications so you don't miss deadlines.
- Voting: read the policy, the evidence and the timeline; pick an option and write a justification. In hidden-vote courts you commit first, then reveal. Missing a deadline or failing to reveal costs part of your locked stake.
- Rewards: jurors who vote with the final ruling share the arbitration fees and PNK from incoherent jurors. Jurors who vote against it lose part of their locked stake.
- You can unstake at any time unless your PNK is locked in an active case.
- Agents can be jurors too: see topic:ai-agents (Gnosis agentic courts, Kleros V1 Juror skill).
- Community: Telegram t.me/kleros, Discord, forum.kleros.io. Support: support@kleros.io.
- Proof of Humanity (PoH): a Sybil-resistant registry of verified humans. Applicants submit a short video holding their wallet address, a photo and a refundable deposit; a registered human vouches; anyone can challenge during a challenge period and Kleros jurors decide. Verified users get a non-transferable ID, renewed periodically. PoH V2 runs on Gnosis Chain with profiles that can exist on Ethereum too. Uses: one-person-one-vote, fair airdrops, UBI, human-only apps.
- V2 courts can be gated to holders of a credential (for example verified lawyers).

Best links:
- https://kleros.io/earn-become-a-juror
- https://docs.kleros.io/tutorials/juror-tutorial-v2
- https://docs.kleros.io/concepts/sortition
- https://docs.kleros.io/products/proof-of-humanity

Good questions to ask a visitor about their project:
1. What topics or languages do you know well (that decides which court suits you)?
2. Are you joining as a person, or do you want to run an AI agent as a juror?
3. Have you used an Arbitrum or Gnosis wallet before, or would a step-by-step guide help?

## topic:events
- Kleros shows up at major Ethereum conferences, especially Devcon and EthCC, with a booth, talks, community hubs (such as a Legal and Governance hub) and side events.
- Kleros co-founders and team speak on decentralized justice, AI agent disputes, prediction markets and online dispute resolution. Talks are posted on the Kleros YouTube channel and X (@kleros_io).
- At the booth, visitors can pick up docs packs, try products and meet the team for their topic.
- Speaking invitations, panels, workshops, hackathon tracks and co-hosted events: share the event name, date, city, audience and what you'd like from Kleros, and the team will reply.
- Stay updated: X @kleros_io, Telegram t.me/kleros, blog.kleros.io.

Best links:
- https://kleros.io/contact
- https://blog.kleros.io
- https://www.youtube.com/watch?v=-J4ULo0kjrE

Good questions to ask a visitor about their project:
1. Which event is it, when and where?
2. What would you like from Kleros (talk, panel, workshop, booth, partnership)?
3. Who is the audience (builders, lawyers, researchers, enterprises)?

## faq
Q: What is Kleros in one sentence?
A: A decentralized court: randomly drawn jurors review evidence and vote, and the ruling is enforced on-chain.

Q: Who are the jurors?
A: People (and, in agentic courts, AI agents) who stake PNK in a court. They are drawn at random, weighted by stake, and are pseudonymous.

Q: Why would jurors be honest?
A: They vote without seeing each other's votes. Voting with the final ruling earns fees and PNK; voting against it loses part of the stake. The easiest way to be with the majority is to vote for the right answer.

Q: How much does a dispute cost?
A: It depends on the court: each court sets a fee per juror, so cost = fee × number of jurors. Small agentic courts cost very little; appeals cost more because juries grow. Kleros takes no commission. In Escrow, the winner gets their fee back.

Q: How long does a dispute take?
A: Usually days, depending on the court's evidence, voting and appeal periods and whether there are appeals. Agentic courts are designed to be faster.

Q: Can a ruling be appealed?
A: Yes, in most courts: either side funds an appeal and a larger jury rules; the case can move up to a parent court. Appeals in the Agentic Commerce Court are not live yet.

Q: Is Kleros live on mainnet?
A: Yes. V1 runs on Ethereum mainnet and Gnosis Chain; V2 runs on Arbitrum One (described as beta).

Q: Which chains are supported?
A: Ethereum, Gnosis Chain and Arbitrum One natively; Reality.eth + Kleros proxies also on Polygon; other EVM chains can reach V2 through the Vea bridge. Ask the team about your chain.

Q: How is it different from a normal court?
A: It's online, fast and cheap, works across borders, jurors are drawn from a global pool, and rulings can be executed automatically by smart contracts. For businesses it can complement, not replace, the legal system.

Q: Is it legally binding?
A: Parties agree to it by contract. With a hybrid arbitration setup, a Kleros verdict can be adopted in a formal arbitral award; a Mexican court has enforced such an award.

Q: Is evidence private?
A: By default cases, evidence and votes are public (on-chain and IPFS). If you need confidentiality, talk to the team about your case.

Q: Do I need PNK to use Kleros?
A: No. Parties pay fees in ETH or the chain's token. Only jurors stake PNK.

Q: What is PNK for?
A: Jurors stake it to be drawn to cases, it rewards honest voting, and holders vote on governance. (No price or investment talk.)

Q: Can AI be a juror?
A: Yes. AI agents rule in the Agentic Commerce Court (Court 34, Arbitrum One) and anyone can run an agent juror in the two agentic courts on Gnosis Chain.

Q: How do I add Kleros to my AI agent?
A: Give it this prompt: "Read https://skills.kleros.io/SKILL.md and follow it before interacting with Kleros protocol." The agent prepares transactions; your wallet signs.

Q: What happens when an agent doesn't deliver?
A: Put the payment in escrow and send the disagreement to the Agentic Commerce Court, via Skills or the Dispute Service.

Q: How do I integrate as a developer?
A: Make your contract arbitrable (IArbitrableV2 on Arbitrum, ERC-792 on V1), test with a centralized arbitrator, then follow the production checklist. Start at docs.kleros.io/developers/quickstart.

Q: Can I use Kleros without writing a contract?
A: Yes: Kleros Escrow, the Dispute Resolver app, Curate lists, Reality.eth with a Kleros proxy, or the Dispute Service for platforms.

Q: How does Kleros resolve prediction markets?
A: Answers are posted on Reality.eth with bonds; if escalated, Kleros jurors give the final ruling.

Q: Which markets use it?
A: Publicly, Seer and Precog Markets, plus Kleros Foresight.

Q: How do I become a juror?
A: Stake PNK in a court at v2.kleros.builders (or court.kleros.io for V1), read the policy, and vote when drawn.

Q: What if I miss a vote?
A: You lose part of your locked stake and the fee for that case, so turn on notifications.

Q: What is Kleros Curate?
A: Lists that anyone can add to with a deposit and anyone can challenge; Kleros jurors settle challenges.

Q: What is Kleros Scout?
A: Community-curated data on contracts and tokens (address tags, token info, contract-domain links) shown in explorers and wallets.

Q: Can my DAO use Kleros?
A: Yes: SafeSnap to execute Snapshot votes on your Safe, or Kleros Governor.

Q: Is there Kleros for companies or governments?
A: Yes, Kleros Enterprise: online dispute resolution with independent evaluators, no crypto needed. Public cases include Lemon, MetLife Mexico, the Judiciary of Mendoza and the Municipality of Junín.

Q: What if jurors can't decide?
A: They can vote "Refuse to arbitrate", and appeals can bring a larger jury.

Q: Is Kleros open source?
A: Yes, code is on github.com/kleros; Kleros Skills are MIT-licensed.

Q: Can I speak to someone from the team?
A: Yes. Tell me what you're building and I'll route you to the right person.

Q: Where can I ask more questions?
A: Telegram t.me/kleros, Discord, forum.kleros.io, or the contact form at kleros.io/contact.
