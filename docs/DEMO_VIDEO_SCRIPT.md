# Demo Video Script

Target length: 90-120 seconds.

Tone: clear product demo, not a pitch-only trailer. Show the product first, then show the Portaldot proof.

## Core Message

World-Cup-Portaldot-Copilot is a lightweight Chrome extension that lets AI watch football with the user. It understands match context, recent replay evidence, and commentary, then connects the same match to a Portaldot three-outcome fan-signal Dapp with verifiable dev-chain transaction evidence.

## Recording Setup

Prepare before recording:

- Chrome extension loaded from `apps/extension/dist`.
- A FIFA page, YouTube football highlight, or World Cup article open.
- Text model configured for AI chat.
- Optional vision/audio providers configured if replay evidence will be shown.
- Portaldot Dapp open or launchable from the extension.
- `docs/evidence/portaldot-devchain-proof.json` open in the editor or terminal for proof evidence.
- Hosted dev-chain endpoint available at `ws://portaldot.maxfugui.top/ws` if showing live Dapp contract reads.

## Scene-by-Scene Script

### 0:00-0:08 - Hook

Screen:

- Browser on a football video or FIFA match page.
- Chrome extension icon visible.

Voiceover:

> When you watch a football match, the stream, players, stats, history, and market signals are usually scattered across different tabs. World-Cup-Portaldot-Copilot brings them into one lightweight Chrome extension.

### 0:08-0:24 - AI Match Copilot

Screen:

- Open the extension side panel.
- Show detected match or manual match selector.
- Ask: `What is happening in this match?`
- Show a concise AI answer with teams, match stage, venue, and current context.

Voiceover:

> The extension identifies the match page, loads structured World Cup context, and lets the user ask natural questions. The AI can explain the teams, match stage, venue, player background, and historical context without forcing the user to leave the page.

### 0:24-0:42 - Replay Evidence

Screen:

- Show Instant Replay controls.
- Ask one example question:
  - `Who was that player?`
  - or `What did the commentator just say?`
- Show that replay frames or ASR transcript can be attached when enabled.

Voiceover:

> When the user misses a moment, instant replay evidence can help. If enabled, the extension attaches recent frames or an audio transcript, so questions like "who was that player?" or "what did the commentator say?" can be answered with actual recent context.

### 0:42-0:58 - Data Package

Screen:

- Show Data Context at the bottom or settings data package page.
- Show match, team, player, venue, and historical data status.

Voiceover:

> The football context is not just scraped from the page. The project includes a structured data package for fixtures, teams, players, venues, and history, with optional real-time API inputs when the user provides their own keys.

### 0:58-1:18 - Portaldot Fan Signal Dapp

Screen:

- Click the Portaldot Fan Signal / Dapp entry from the extension.
- Dapp opens.
- Show three choices: Team A, Draw, Team B.
- Show Portaldot network section and wallet area.

Voiceover:

> From the same match context, the user can open a Portaldot fan-signal Dapp. The Dapp keeps the market intentionally simple: Team A wins, draw, or Team B wins. External market data is only reference context; the Portaldot contract state is independent.

### 1:18-1:38 - Onchain Proof

Screen:

- Show `docs/evidence/portaldot-devchain-proof.json` or terminal output.
- Highlight:
  - contract address;
  - deploy tx;
  - create market tx;
  - support TeamA tx;
  - `TransactionFeePaid`;
  - pool after support.

Voiceover:

> For the hackathon proof, the ink! contract was deployed and called on a hosted Portaldot-compatible contracts dev chain. The evidence includes contract deployment, market creation, a payable TeamA support transaction from Bob, fee events, and the updated pool state.

On-screen evidence:

```text
Live Dapp: http://portaldot.maxfugui.top/
Contract: 5EkRCoW33vJ4yh6nn11o9sC7htAtos4bcBmzQGv4Qy5bjGn9
Deploy tx: 0xe3bf1f2a217e16ea862a4783de4f9942b46421c3ecf17215236d44995071c389
Create market tx: 0x4176dd45e6523dab1df2377e6da84f6668acbc2bef23430b96ce825e60828a18
Support TeamA tx: 0xd8ad83117462e17b1020a8c5801133a3367ded4fe741c3d6c8cfa2245660d0c7
TeamA pool: 1,000,000,000,000
```

### 1:38-1:52 - Boundary And Close

Screen:

- Show README or submission page with "local/dev proof" wording.
- End on Dapp + extension side by side if possible.

Voiceover:

> This submission is honest about the boundary: the current proof is hosted local/dev-chain contract evidence, while mainnet deployment depends on official native POT access and contracts runtime compatibility. The MVP is runnable, the core contract is open source, and the product flow is ready to demonstrate.

## Short Demo Scene Description

A reviewer opens a football page, launches the Chrome extension, and asks the AI about the match. The assistant uses structured World Cup context and optional replay/audio evidence to answer. The reviewer then opens the Portaldot Fan Signal Dapp for the same match, sees the Team A / Draw / Team B market, and reviews dev-chain transaction evidence showing contract deployment, market creation, a payable support transaction, fee events, and updated pool state.

## Recording Checklist

- [ ] Show the Chrome extension name clearly.
- [ ] Show match detection or manual match selection.
- [ ] Ask at least one AI match-context question.
- [ ] Ask one replay-aware question.
- [ ] Show data package/context status.
- [ ] Open the Portaldot Dapp.
- [ ] Show Team A / Draw / Team B.
- [ ] Show contract address and tx hashes.
- [ ] Show fee event or `TransactionFeePaid`.
- [ ] Show pool state after support.
- [ ] Say clearly that this is hosted local/dev-chain proof, not claimed mainnet deployment.
