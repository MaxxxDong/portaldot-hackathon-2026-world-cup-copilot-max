# Demo Package

This document is the working demo package for World-Cup-Portaldot-Copilot. It is written for the Portaldot hackathon review flow: short product story, reproducible evidence, clear POT boundary, and one core demo path.

## Demo Entry Points

| Item | Value |
| --- | --- |
| Chrome extension source | `apps/extension` |
| Extension build output | `apps/extension/dist` |
| Dapp source | `apps/web` |
| Contract source | `contracts/world_cup_tri_market` |
| Portaldot RPC smoke target | `wss://mainnet.portaldot.io` |
| Hosted dev-chain contract path | `ws://portaldot.maxfugui.top/ws` running `substrate-contracts-node 0.42.0-f209befc88c` |
| Dev-chain evidence | `docs/evidence/portaldot-devchain-proof.json` |
| Live Dapp | http://portaldot.maxfugui.top/ |
| Demo video | To be filled before final submission |

Video script:

```text
docs/DEMO_VIDEO_SCRIPT.md
```

## One Core Demo Flow

Target length: 60-90 seconds.

1. Open a World Cup match page, replay, article, or highlight page.
2. Open the Chrome extension side panel.
3. Show the detected match or manually select the correct match.
4. Ask: "What is happening in this match?"
5. Ask a replay-aware question: "Who was that player?", "Who scored?", or "What did the commentator say?"
6. Show that the answer uses structured match context plus optional replay/audio evidence when enabled.
7. Open the Portaldot Fan Signal Dapp from the extension.
8. Show the three-outcome market: Team A wins, draw, Team B wins.
9. Submit a local/dev onchain transaction.
10. Show tx evidence: hash, block, event, pool update, and fee/balance signal.

## What To Show On Screen

| Segment | Evidence |
| --- | --- |
| Extension identity | Extension name is `World-Cup-Portaldot-Copilot`, not the original project name. |
| Match context | Detected/manual match, teams, fixture, venue, player context, data package status. |
| AI copilot | Conversational answer grounded in data and replay evidence. |
| Instant replay | Clear user-controlled image/audio toggles and status line. |
| Portaldot entry | Button opens the Dapp for the selected match market. |
| Dapp | Wallet connection, market state, Team A / Draw / Team B options. |
| Chain proof | Transaction hash, block/event, pool or balance update. |
| Boundaries | Mainnet POT and iBridge/iSwap are not overstated; dev-chain proof is declared. |

## POT / Chain Evidence

Use this wording in the demo or README when explaining POT:

```text
The current public demo uses a Portaldot-compatible hosted dev chain to show native-token style fees, balances, and transaction evidence. We do not claim mainnet contract deployment yet because native mainnet POT access and the current contracts runtime compatibility path still need official confirmation.
```

Do not say:

```text
The contract is already deployed on Portaldot mainnet with real POT.
```

unless the final contract address, tx hash, fee, signer, and native POT source are verified.

### Captured Dev-Chain Proof

| Step | Tx Hash | Fee |
| --- | --- | --- |
| Deploy contract | `0xe3bf1f2a217e16ea862a4783de4f9942b46421c3ecf17215236d44995071c389` | `1838354893` |
| Create demo market | `0x4176dd45e6523dab1df2377e6da84f6668acbc2bef23430b96ce825e60828a18` | `1255774585` |
| Bob supports TeamA | `0xd8ad83117462e17b1020a8c5801133a3367ded4fe741c3d6c8cfa2245660d0c7` | `1456031776` |

Contract address:

```text
5EkRCoW33vJ4yh6nn11o9sC7htAtos4bcBmzQGv4Qy5bjGn9
```

Pool after Bob's support:

```text
TeamA: 1,000,000,000,000
Draw: 0
TeamB: 0
Total: 1,000,000,000,000
```

Re-run command:

```bash
npm run proof:portaldot
```

Run it against the hosted dev-chain endpoint. Omit `PORTALDOT_DEVCHAIN_WS` only when you intentionally want to use a local node on `ws://127.0.0.1:9944`. The script uses a unique deployment salt by default, so it can be re-run on the same dev chain.

```powershell
$env:PORTALDOT_DEVCHAIN_WS="ws://portaldot.maxfugui.top/ws"
npm run proof:portaldot
```

To make the Dapp read the proof contract during recording:

```powershell
$env:VITE_PORTALDOT_WS_URL="ws://portaldot.maxfugui.top/ws"
$env:VITE_PORTALDOT_CONTRACT_ADDRESS="5EkRCoW33vJ4yh6nn11o9sC7htAtos4bcBmzQGv4Qy5bjGn9"
npm run dev:web
```

## Screenshot Checklist

| Evidence | Suggested File |
| --- | --- |
| Extension side panel smoke | `docs/assets/demo/01-chrome-extension-smoke.png` |
| Portaldot Dapp page | `docs/assets/demo/02-portaldot-dapp.png` |
| Wallet connect | `docs/assets/demo/03-wallet-connect.png` |
| Dev-chain transaction proof | `docs/assets/demo/04-portaldot-contract-proof.png` |

The current `docs/assets/demo` directory may contain older evidence screenshots. Refresh these before final submission so filenames and content match the Portaldot demo path.

## Failure Points And Mitigations

| Risk | Mitigation |
| --- | --- |
| Wallet extension not authorized for local Dapp | Show authorization step once before recording. |
| Local/dev node reset loses old contract state | Redeploy before recording and keep the deploy command/script ready. |
| Browser blocks local websocket or mixed content | Use local HTTP Dapp for local node demos, or explicitly allow the local endpoint. |
| ASR returns empty transcript | Phrase the result as "ASR unavailable" and rely only on visual/subtitle evidence. |
| Mainnet POT remains unavailable | Use declared dev-chain proof and keep the official Discord request as the mainnet follow-up. |

## Verification Commands

```bash
npm run smoke:portaldot
npm run proof:portaldot
npm run check:extension
npm run test:extension
npm run lint:extension
npm run build:extension
npm run build:web
```

Run the full list before the final public release. For documentation-only edits, at minimum run the README/link/sensitive-term checks described in `docs/RELEASE_CHECKLIST.md`.
