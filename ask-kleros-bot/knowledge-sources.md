# Sources for knowledge.md

Web pages were read with WebFetch, because this workspace's network blocks docs.kleros.io and kleros.io for curl. Every docs.kleros.io link in knowledge.md also appears in the official index https://docs.kleros.io/llms.txt. Internal Slack was used only to learn what is current. No prospect or client names, numbers, deals or unreleased plans from Slack were copied into the knowledge base.

## General
- site/docs-packs.js (kept consistent: Court 34, Gnosis agentic courts, Skills prompt, Escrow/x402 PoC, Reality integration, Curate/Scout, enterprise links)
- https://docs.kleros.io/llms.txt (page index; used to check that the links exist)

## topic:basics
- https://docs.kleros.io/welcome/faq (chains, jurors, appeals, privacy, PNK not needed by parties)
- https://docs.kleros.io/court/how-it-works (lifecycle, sortition, appeals n×2+1, fees/coherence, dispute kits, V1 vs V2)
- https://docs.kleros.io/court/overview (V1 Ethereum/Gnosis, V2 Arbitrum, beta, Vea cross-chain)
- https://docs.kleros.io/concepts/pnk-token (PNK utility)
- Concepts dispute-resolution and sortition pages: existence confirmed via llms.txt

## topic:prediction-markets
- https://docs.kleros.io/products/reality
- https://docs.kleros.io/developers/products/reality/integration (chains: Ethereum, Gnosis, Arbitrum One, Polygon; testnets; integrations@kleros.io; question templates)
- https://docs.kleros.io/products/foresight (experimental, built on Seer, Gnosis)
- https://seer.pm (Seer uses Kleros as arbiter for Reality.eth answers)
- https://blog.kleros.io/seer-crafting-smarter-prediction-markets-for-a-complex-world/
- https://kleros.io/web3 (Kleros Oracle description; Seer and Precog Markets named as users)
- Slack #team (JuanRah, Fortunato updates): replaying disputed Polymarket markets in the Agentic Commerce Court and backtesting a sports oracle. **Unsure:** I found no public Kleros page about this, so the knowledge base describes it only generically, with no platform name and no figures. If it has been announced publicly (for example in "This Week in Kleros"), the team could add the name and the results.

## topic:ai-agents
- https://docs.kleros.io/ai-tools/overview (tools and status, Gnosis agentic courts KIP-93, waitlist, x402/ERC-8183 status)
- https://docs.kleros.io/ai-tools/agentic-commerce-court (Court 34, AI jurors; appeals not live, human appeal in development, so this is not promised)
- https://skills.kleros.io/ and https://skills.kleros.io/SKILL.md (5 live skills, beta, MIT, the wallet signs)
- https://docs.kleros.io/ai-tools/dispute-service/overview (MCP endpoint, partner keys, experimental)
- https://docs.kleros.io/ai-tools/agent-reputation (ERC-8004 registries, public testnet)
- https://ai.kleros.io/ (Verify/Transact/Optimize/Resolve, Trivium, contact form topics)
- https://agents.kleros.builders/ (dashboard loads; needs JS)
- **Unsure:** the ai-tools overview says "Humans can appeal rulings made in the agent court", but the Agentic Commerce Court page says appeals are not live. The knowledge base says appeals are not live yet in Court 34.
- **Left out:** exact Court 34 parameters (min stake 11,000 PNK, fee 0.00027 ETH per juror) and the Gnosis fees (0.75 and 2 xDAI per juror), because governance can change them. The KB says only "small".

## topic:curation
- https://docs.kleros.io/products/curate (Light/Stake/Classic, deprecation of Classic, Curation Court)
- https://docs.kleros.io/products/scout (registries, Blockscout/Otterscan/MetaMask Snap/Uniswap/Zerion)
- https://kleros.io/web3 (Ledger web3allowlist, 1inch, MetaMask named)
- https://curate.kleros.io/ (official app linked from docs and kleros.io/web3)
- Slack #team: the new Curate interface has launched, and Scout features are moving into Curate. **Unsure:** whether Scout will be retired as a separate frontend. This is internal, so the KB does not say so. Re-check before events.

## topic:developers
- https://docs.kleros.io/developers/quickstart (npm packages, extraData, Arbitrum Sepolia, SDK)
- https://docs.kleros.io/developers/arbitrable-apps/arbitrable-guide (IArbitrableV2, templates, evidence)
- https://docs.kleros.io/products/escrow (V1/V2, flow, fees)
- Centralized-arbitrator and production-checklist pages: existence confirmed via llms.txt (also used in docs-packs.js)
- https://github.com/kleros

## topic:enterprise
- https://docs.kleros.io/enterprise/enterprise (offer, sectors, recognition, getting started)
- https://docs.kleros.io/enterprise/case-studies (public: Lemon, MetLife Mexico, Judiciary of Mendoza, Municipality of Junín)
- https://docs.kleros.io/enterprise/legal (contract basis, hybrid award, New York Convention, Guadalajara enforcement, clause tips)
- https://kleros.io/contact
- Slack: enterprise pilots and leads (several named organisations) were deliberately **not** named. "Agentic court services for organisations" is described only in general terms, as enterprise copy now includes agentic services. **Unsure:** check with the enterprise team that this line is OK to say publicly.
- Left out the headline numbers on the enterprise page (2,500+ cases, 100% compliance) so the KB stays evergreen.

## topic:governance
- https://docs.kleros.io/products/safesnap
- https://docs.kleros.io/developers/examples/dao-governance
- https://docs.kleros.io/products/governor (V1 mainnet/Gnosis, V2 only on Arbitrum Sepolia)
- https://forum.kleros.io (linked from the official docs)

## topic:jurors
- https://kleros.io/earn-become-a-juror
- https://docs.kleros.io/tutorials/juror-tutorial-v2 (wallet, max 4 courts, unstaking, support@kleros.io)
- https://docs.kleros.io/products/proof-of-humanity (PoH V2 on Gnosis, vouching, challenges)
- Left out the suggested PNK amounts and buying routes, to avoid any investment talk.

## topic:events
- Slack #devcon-2026-mumbay and #upvote (booth, hubs, talks posted on YouTube/X): used only for the general description.
- "Kleros does not pay for promotion": from the user's stored profile, not from a public page.
- https://www.youtube.com/watch?v=-J4ULo0kjrE (talk linked from ai.kleros.io and docs-packs.js)

## faq
- Built from the sources above. Slack searches ("booth", "Devcon questions", "Ask Kleros") turned up no written list of what visitors actually asked. The FAQ is therefore based on the docs FAQ, the docs-packs and common integration questions. **Gap:** after the next event, add the real questions booth staff hear.

## Other unsure items
- The docs-packs.js line "resolving disputes since 2019" and the docs FAQ ("Court on Ethereum mainnet since 2018") disagree. The KB uses no years.
- Polygon support for Reality.eth + Kleros proxies comes from the integration guide only. A BSC proxy is in progress internally and is left out until it ships.
