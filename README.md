# World-Cup-Portaldot-Copilot

World-Cup-Portaldot-Copilot is a lightweight Chrome extension and Portaldot fan-signal demo for watching football with an AI copilot. It helps users understand a match, replay a recent moment, connect structured World Cup context, and open a Portaldot-powered three-outcome market view for the selected match.

The product is built for the PortalDot Hackathon 2026 submission format. The repository contains the Chrome extension, the Portaldot-facing Dapp, the ink! smart contract source, World Cup reference data, and the public demo documentation.

## Basic Info

| Field | Value |
| --- | --- |
| Project Name | World-Cup-Portaldot-Copilot |
| Suggested Submission Repository | `portaldot-hackathon-2026-world-cup-copilot-max` |
| Track | Native Onchain Apps / Consumer AI x Sports / Builder Tools |
| Team Name | Max |
| Main Contact | To be filled in the final DoraHacks submission form |
| License | CC BY-NC-SA 4.0 |

## Project Overview

### Problem Statement

Watching a football match is increasingly fragmented. A fan may have the live stream, a fixture page, match statistics, social discussion, prediction markets, and AI tools open in separate tabs. This creates three problems:

- Match context is hard to understand quickly: lineups, player background, match stage, venue, history, and current momentum are scattered.
- Important moments are easy to miss: users often ask "who was that player?", "who scored?", or "what did the commentator just say?" after the moment has already passed.
- Fan market signals are disconnected from the viewing experience: users need to leave the match context to check sentiment, odds, or market activity.

### Solution

World-Cup-Portaldot-Copilot turns the browser into an AI match companion:

- The Chrome extension identifies the current football page and loads the closest match context.
- AI chat explains the match, players, venue, team history, market signals, and recent replay evidence.
- Optional instant replay captures recent visual frames and audio snippets only when the user enables them, then attaches them as evidence when the question needs it.
- A curated World Cup data package provides fixture, team, player, venue, and historical context without forcing users to assemble the database themselves.
- A Portaldot Dapp exposes a simple three-outcome fan-signal market: Team A wins, draw, or Team B wins.

### Blockchain Relevance

The blockchain component is intentionally narrow and verifiable. Instead of building a broad betting exchange, the MVP demonstrates a Portaldot-compatible onchain fan-signal flow:

- A three-outcome match market is represented by an ink! smart contract.
- Users can support one of three outcomes: Team A, draw, or Team B.
- Contract state records pool totals, market status, and claimable outcomes.
- Portaldot native-token style fees and balances are shown through a local/dev chain proof path, matching the current hackathon PoC pattern used by other teams.

External markets such as Polymarket are treated only as analysis/reference signals. They are not used as the settlement source for the Portaldot contract.

## Product Summary

This project combines a practical consumer product with a small onchain primitive:

- **AI watches with you.** Users ask natural questions such as "who was that player?", "what just happened?", "what did the commentator say?", or "how is this match trending?".
- **A lightweight Chrome extension.** The product sits beside the page the user is already watching. It does not require a new full-screen app or a heavy desktop client.
- **Replay-aware answers.** When enabled, the assistant can use recent video frames and audio transcription as evidence for the user's question.
- **One-click football data context.** Core World Cup fixtures, teams, players, venues, and history are packaged and updated as structured data.
- **Portaldot fan signal.** The Dapp turns the selected match into a simple three-outcome onchain market view.
- **BYOK AI model setup.** Users bring their own AI provider keys; the project does not store or resell model credentials.

## Current MVP Status

### What Already Works

- Chrome extension project separated from the original codebase and renamed for Portaldot.
- Popup and side-panel experience for AI match analysis.
- Match recognition and manual match selection flow.
- Data package support for World Cup fixtures, teams, players, venues, and historical context.
- Optional instant replay evidence for recent image frames.
- Optional recent audio capture and ASR-based transcript attachment.
- Provider presets for text, vision, and audio/transcription models.
- Portaldot Dapp shell with Portaldot RPC configuration and injected wallet integration path.
- Portaldot market registry generated for fixture-linked three-outcome fan signals.
- ink! 5.1.1 contract source and WASM artifact path for a World Cup tri-market under `contracts/world_cup_tri_market`.
- Local/dev contracts proof script: `npm run proof:portaldot`.
- Dev-chain evidence captured in `docs/evidence/portaldot-devchain-proof.json`: deploy, create market, support TeamA, fee events, and pool update.
- CC BY-NC-SA 4.0 license included at repository root.

### What Is Unfinished

- Portaldot mainnet contract deployment is not complete.
- Native mainnet POT acquisition is not publicly documented by Portaldot at the time of this README.
- The live iBridge/iSwap app URLs have not been confirmed as publicly operable.
- Browser-side final transaction signing still needs a public demo recording pass, but the hosted Dapp is live and wired to the remote dev-chain proof contract.
- Match settlement currently requires a manual/demo oracle path; automated official result settlement is future work.

### What Is Mocked Or Simulated

- The current fan-signal odds/liquidity seed can be initialized from reference values for demo usability.
- The onchain market demo should use a local/dev Portaldot-compatible chain until mainnet POT access and runtime compatibility are available.
- Replay image/audio evidence is user-enabled browser evidence, not an official broadcast feed or sports data provider.
- AI analysis is advisory context only; it is not financial advice, betting advice, or an official match feed.

## Technical Architecture

```text
Football page / video / match article
        |
        v
Chrome Extension (MV3)
  - match detection
  - AI chat
  - instant replay frames
  - optional audio ASR
  - local data package
  - sports API user keys
        |
        v
Portaldot Fan Signal Dapp
  - Portaldot RPC
  - injected wallet
  - market registry
  - contract metadata
        |
        v
ink! Tri-Market Contract
  - Team A
  - Draw
  - Team B
  - support / close / resolve / claim
```

### Core Tech Stack

| Layer | Stack |
| --- | --- |
| Extension | Chrome Extension MV3, TypeScript, React |
| Web Dapp | Vite, React, TypeScript |
| Chain Client | `@polkadot/api`, `@polkadot/api-contract`, `@polkadot/extension-dapp` |
| Contract | Rust, ink!, cargo-contract |
| Data | Static World Cup reference package plus optional user-provided sports APIs |
| AI | User-provided OpenAI-compatible text/vision endpoints and ASR providers |

## Smart Contracts

### Contract Directory

```text
contracts/world_cup_tri_market/
```

### Key Contract Responsibilities

- Create or configure match markets.
- Accept support for three outcomes: Team A, draw, Team B.
- Track pool totals and participant positions.
- Close a market before result resolution.
- Resolve the final outcome through an authorized/manual demo oracle.
- Allow users to claim from the resolved market where applicable.

### Deployment Strategy

The current Portaldot ecosystem appears to have a known contract runtime compatibility gap for modern ink! contracts. Other hackathon teams are using a similar PoC pattern:

- custom ink! contract logic is demonstrated on `substrate-contracts-node` or a Portaldot-compatible local/dev contracts environment;
- native Portaldot pallet transactions are used to show POT-style transaction evidence where possible;
- README files explicitly disclose the current limitation and avoid claiming unsupported mainnet contract deployment.

This project follows the same conservative approach:

```text
Contract PoC: substrate-contracts-node / local contracts dev chain
Portaldot integration: mainnet RPC smoke test + wallet/Dapp integration + dev-node POT-style transaction evidence
Mainnet deployment: pending official native POT access and compatible contracts runtime support
```

## Local Portaldot Status

| Question | Current Answer |
| --- | --- |
| Can the project connect to Portaldot RPC? | Yes, via `wss://mainnet.portaldot.io` smoke test. |
| Can the project run a local/dev proof path? | Yes. `npm run proof:portaldot` was run against a hosted `substrate-contracts-node 0.42.0-f209befc88c` dev chain at `ws://portaldot.maxfugui.top/ws`. |
| Can custom contract logic be called? | Yes on the hosted local/dev contracts PoC path: deploy, create market, and payable `support()` succeeded. |
| Can native-token style fees be shown? | Yes on the hosted dev-chain proof: `transactionPayment.TransactionFeePaid` was captured for deploy/create/support. |

## POT Gas / Fee Evidence

### Which Actions Consume Native Fees

- Contract deployment or instantiation in the contracts PoC environment.
- Supporting Team A, draw, or Team B in the tri-market contract.
- Closing, resolving, and claiming from a market.
- Optional native pallet proof transaction such as `balances.transferKeepAlive` on a Portaldot dev node.

### Captured Dev-Chain Evidence

Full evidence: `docs/evidence/portaldot-devchain-proof.json`.

Summary:

| Step | Tx Hash | Fee |
| --- | --- | --- |
| Deploy contract | `0xe3bf1f2a217e16ea862a4783de4f9942b46421c3ecf17215236d44995071c389` | `1838354893` |
| Create market | `0x4176dd45e6523dab1df2377e6da84f6668acbc2bef23430b96ce825e60828a18` | `1255774585` |
| Bob supports TeamA | `0xd8ad83117462e17b1020a8c5801133a3367ded4fe741c3d6c8cfa2245660d0c7` | `1456031776` |

Contract address in the local/dev proof:

```text
5EkRCoW33vJ4yh6nn11o9sC7htAtos4bcBmzQGv4Qy5bjGn9
```

Pool state after Bob supports TeamA:

```text
TeamA: 1,000,000,000,000
Draw: 0
TeamB: 0
Total: 1,000,000,000,000
```

### How The Demo Shows It

The demo evidence package should include:

- transaction hash;
- block hash or block number;
- signer account;
- fee value where the node exposes it;
- before/after balance or pool-state change;
- emitted events such as `system.ExtrinsicSuccess`, `balances.Transfer`, or contract events.

### Important POT Boundary

No public, verified path has been found yet for buying or claiming native Portaldot mainnet POT. DEX listings using the `POT` ticker on other chains must not be treated as native Portaldot gas unless an official bridge path is confirmed.

## Installation & Setup

### Requirements

- Node.js 20+
- npm
- Chrome or Chromium browser
- Polkadot.js / Portaldot-compatible wallet extension for Dapp signing
- Rust and cargo-contract for contract work

### Install Dependencies

```bash
npm install
npm --prefix apps/extension install
```

### Build The Chrome Extension

```bash
npm run build:extension
```

Load the built extension from:

```text
apps/extension/dist
```

### Run The Dapp

```bash
npm run dev:web
```

For a hosted dev-chain proof demo, point the Dapp to the live dev-chain endpoint and proof contract address:

```bash
VITE_PORTALDOT_WS_URL=ws://portaldot.maxfugui.top/ws VITE_PORTALDOT_CONTRACT_ADDRESS=5EkRCoW33vJ4yh6nn11o9sC7htAtos4bcBmzQGv4Qy5bjGn9 npm run dev:web
```

On Windows PowerShell:

```powershell
$env:VITE_PORTALDOT_WS_URL="ws://portaldot.maxfugui.top/ws"
$env:VITE_PORTALDOT_CONTRACT_ADDRESS="5EkRCoW33vJ4yh6nn11o9sC7htAtos4bcBmzQGv4Qy5bjGn9"
npm run dev:web
```

### Build The Dapp

```bash
npm run build:web
```

### Portaldot RPC Smoke Test

```bash
npm run smoke:portaldot
```

This is a read-only check. It does not submit transactions and does not spend POT.

### Local Dev-Chain Proof

Run the proof against the hosted dev-chain endpoint, or omit the environment variable to use a local node on `ws://127.0.0.1:9944`:

```bash
PORTALDOT_DEVCHAIN_WS=ws://portaldot.maxfugui.top/ws npm run proof:portaldot
```

The proof script deploys the contract, creates the demo market, sends one payable `support()` call, queries pool state, and writes:

```text
docs/evidence/portaldot-devchain-proof.json
```

### Extension Verification

```bash
npm run check:extension
npm run test:extension
npm run lint:extension
```

## Demo

### Demo Links

| Item | Link |
| --- | --- |
| Live Dapp | http://portaldot.maxfugui.top/ |
| Demo Video | To be filled before final submission |
| Repository | https://github.com/MaxxxDong/portaldot-hackathon-2026-world-cup-copilot-max |

### One Core Demo Flow

1. Open a football match page, highlight, replay, or FIFA/World Cup article.
2. Open the Chrome extension side panel.
3. Let the extension identify the closest match, or manually select the match.
4. Ask the AI: "What is happening in this match?"
5. Ask a replay-aware question such as "Who was that player?" or "What did the commentator say?"
6. Show the structured data context: fixture, teams, venue, historical context, players, and market reference signals.
7. Open the Portaldot Fan Signal Dapp from the extension.
8. Select Team A, draw, or Team B in the three-outcome market.
9. Submit a dev-chain transaction and show transaction evidence, pool update, and balance/fee information.

### Demo Scene Description

A reviewer watches the assistant identify a match, explain the game context, use recent replay evidence for a user question, then jump into a Portaldot fan-signal Dapp for the same match. The Dapp demonstrates a three-outcome market state and a local/dev onchain transaction proof, showing how World Cup attention can flow from AI context into a Portaldot-native interaction.

## Roadmap

### Completed

- Independent Portaldot project split.
- Chrome extension rename and Portaldot market entry.
- Portaldot RPC smoke test.
- World Cup data package and market registry.
- ink! tri-market contract source and local/dev contract proof.
- Provider settings for text, vision, and ASR models.
- Public README and demo documentation aligned with the hackathon template.

### Next Phase

- Add a clean demo video using the official one-core-flow script.
- Confirm official Portaldot native POT acquisition path if it becomes available.
- Replace dev-node proof with mainnet deployment when contracts runtime and native POT access are ready.
- Add official match-result oracle or structured manual settlement workflow.

## Team

| Member | Role |
| --- | --- |
| Max | Product, engineering, demo coordination |

## Documentation

- `docs/DEMO_PACKAGE.md` - demo script, evidence checklist, and submission links.
- `docs/DEMO_VIDEO_SCRIPT.md` - video narration, screen actions, and recording checklist.
- `docs/HACKATHON_SUBMISSION.md` - copy-ready hackathon submission draft.
- `docs/PORTALDOT_DEVCHAIN_EVIDENCE.md` - local/dev deploy, transaction, fee, and pool evidence.
- `docs/ARCHITECTURE.md` - system architecture.
- `docs/MARKET_RULES.md` - tri-market behavior and boundaries.
- `docs/RISK_REVIEW.md` - risk and limitation review.

## License

CC BY-NC-SA 4.0. See `LICENSE`.

This is a strict non-commercial share-alike license. It permits sharing and
adaptation with attribution, but does not permit commercial use without separate
permission.
