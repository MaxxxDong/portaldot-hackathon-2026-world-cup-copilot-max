# PortalDot Hackathon Submission Draft

This document is the copy-ready submission draft for World-Cup-Portaldot-Copilot. Keep it aligned with the root `README.md`; the README is the canonical public entry point.

## Basic Info

| Field | Value |
| --- | --- |
| Team Name | Max |
| Project Name | World-Cup-Portaldot-Copilot |
| Track | Native Onchain Apps / Consumer AI x Sports / Builder Tools |
| Main Contact | To be filled in DoraHacks / Discord submission |
| Team Members | Max - product, engineering, demo coordination |
| Repository Name | `portaldot-hackathon-2026-world-cup-copilot-max` |
| License | CC BY-NC-SA 4.0 |

## Product Summary

World-Cup-Portaldot-Copilot is a lightweight Chrome extension that lets an AI watch football with the user. It identifies the current match, loads structured World Cup context, answers questions about teams and players, and can use recent replay frames or audio transcripts when the user asks what just happened.

The product connects this AI viewing flow to a Portaldot fan-signal Dapp. For the selected match, the Dapp exposes a simple three-outcome market: Team A wins, draw, or Team B wins. The goal is not to build a full betting exchange, but to demonstrate how match attention can move from an AI browser copilot into a small, verifiable Portaldot-native interaction.

The MVP combines three parts: a Chrome extension for live match understanding, a curated football data package for match context, and an ink! tri-market contract for onchain fan-signal state. External market data can be used as analysis context, but Portaldot contract settlement is independent from external markets.

## Current MVP Status

### What Already Works

- Independent Chrome extension project and Portaldot Dapp have been separated from the original codebase.
- The extension supports match recognition, manual match selection, AI chat, model provider settings, and data package loading.
- Optional replay evidence can attach recent image frames and ASR transcript text when enabled by the user.
- World Cup fixture, team, venue, player, and historical data packages are available as structured context.
- Portaldot market registry connects fixture identity to Team A / Draw / Team B fan-signal markets.
- Portaldot RPC smoke test is available for `wss://mainnet.portaldot.io`.
- ink! 5.1.1 tri-market contract source exists under `contracts/world_cup_tri_market`.
- Local/dev contracts proof is complete: deploy, create market, support TeamA, fee events, and pool update are captured in `docs/evidence/portaldot-devchain-proof.json`.

### What Is Unfinished

- Portaldot mainnet contract deployment is pending official native POT access and contracts runtime compatibility.
- Final public demo video still needs to be recorded.
- Official iBridge/iSwap operational URLs have not been confirmed.
- Automated official match-result settlement is future work.

### What Is Mocked Or Simulated

- Initial market liquidity/odds can be seeded for demo usability.
- The current onchain proof path uses a hosted local/dev Portaldot-compatible node until mainnet deployment is possible.
- Match result resolution uses a manual/demo oracle path in the MVP.
- AI answers are analysis and context only, not official sports data or financial advice.

## Local Portaldot Status

| Question | Answer |
| --- | --- |
| Can you run a Portaldot-compatible dev-chain proof path? | Yes. The proof was run on a hosted `substrate-contracts-node 0.42.0-f209befc88c` endpoint at `ws://portaldot.maxfugui.top/ws`. |
| Is the project connected to Portaldot RPC? | Yes, through read-only smoke testing against `wss://mainnet.portaldot.io`. |
| Can contract logic be called? | Yes on the hosted local/dev contracts PoC path: deploy, create market, and payable `support()` succeeded. |
| Can POT gas / fee usage be shown? | Yes on the dev-chain proof through `transactionPayment.TransactionFeePaid` events. |

## POT Gas / Fee Status

### Can You Show POT Gas / Fee Usage?

Yes for the dev-chain proof path. Mainnet POT usage is not claimed until native POT access and deployment evidence are verified.

### Which Actions Consume Fees?

- Market contract deployment or instantiation.
- Supporting Team A, draw, or Team B.
- Resolving or claiming from a market.
- Optional native pallet proof transaction such as `balances.transferKeepAlive`.

### How Will You Show It?

Captured evidence:

| Step | Signer | Tx Hash | Fee |
| --- | --- | --- | --- |
| Deploy contract | Alice | `0xe3bf1f2a217e16ea862a4783de4f9942b46421c3ecf17215236d44995071c389` | `1838354893` |
| Create demo market | Alice | `0x4176dd45e6523dab1df2377e6da84f6668acbc2bef23430b96ce825e60828a18` | `1255774585` |
| Support TeamA | Bob | `0xd8ad83117462e17b1020a8c5801133a3367ded4fe741c3d6c8cfa2245660d0c7` | `1456031776` |

Contract address in the local/dev proof:

```text
5EkRCoW33vJ4yh6nn11o9sC7htAtos4bcBmzQGv4Qy5bjGn9
```

Pool after support:

```text
TeamA: 1,000,000,000,000
Draw: 0
TeamB: 0
Total: 1,000,000,000,000
```

Full JSON evidence: `docs/evidence/portaldot-devchain-proof.json`.

## Demo Links

| Item | Link |
| --- | --- |
| Live Dapp | http://portaldot.maxfugui.top/ |
| Demo Video | To be filled before final submission |
| Repository | https://github.com/MaxxxDong/portaldot-hackathon-2026-world-cup-copilot-max |

## Demo Scene Description

A reviewer opens a football page and launches the Chrome extension. The extension identifies or lets the user select the match, loads structured World Cup context, and answers an AI chat question about the game. The user then asks about a recent moment, and the assistant uses enabled replay/audio evidence to answer. From the same panel, the reviewer opens the Portaldot Fan Signal Dapp, selects Team A, draw, or Team B, submits a dev-chain transaction, and sees the onchain state update.

Video script: `docs/DEMO_VIDEO_SCRIPT.md`.

## Technical Highlights

- Chrome Extension MV3 side panel with AI chat, match context, replay evidence, and Dapp entry.
- BYOK model configuration for text, vision, and ASR providers.
- Structured football data package for fixtures, teams, players, venues, and historical analysis.
- Portaldot RPC smoke test and injected wallet integration path.
- ink! tri-market contract design with three-outcome support and dev-chain proof for deploy/create/support.
- Conservative blockchain disclosure that separates local/dev proof from unverified mainnet deployment.

## Declaration Notes

Before final submission, verify:

- repository is public;
- repository name follows `portaldot-hackathon-2026-[project-name]-[team-name]`;
- root `README.md` follows the official template;
- root `LICENSE` is present;
- no `.env`, API keys, wallet private keys, caches, `dist`, or `node_modules` are committed;
- demo video and live demo links are filled;
- dev-chain/mainnet limitations are clearly declared;
- `docs/evidence/portaldot-devchain-proof.json` remains in the public repository.
