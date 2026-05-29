# World Cup Tri Market ink! Contract

This is the active ink! contract for the Portaldot version of `World-Cup-Portaldot-Copilot`.

## Scope

The MVP contract models one football match as three possible outcomes:

- `TeamA`
- `Draw`
- `TeamB`

The current proofed flow is:

1. Owner deploys the contract.
2. Owner creates a market for a match.
3. A user supports one outcome by calling payable `support(market_id, outcome)`.
4. The contract records per-outcome pools and total pool size.

Close, resolve, claim, caps, and resolver governance are planned for the next contract iteration.

## Current Toolchain

| Item | Value |
| --- | --- |
| ink! | `5.1.1` |
| cargo-contract | `5.0.1` |
| artifact | `target/ink/world_cup_tri_market.contract` |
| local proof node | `substrate-contracts-node 0.42.0-f209befc88c` |

## Commands

Run unit tests:

```bash
cargo test
```

Build the contract artifact:

```bash
cargo contract build --release
```

On this Windows machine, `cargo-contract 5.0.1` is run inside Linux Docker because the native Windows/MSVC build path failed while compiling Binaryen. See `../../docs/INK_TOOLCHAIN_NOTES.md`.

## Proof

The local/dev proof has been captured in:

```text
../../docs/evidence/portaldot-devchain-proof.json
```

Proof summary:

- Contract address: `5EkRCoW33vJ4yh6nn11o9sC7htAtos4bcBmzQGv4Qy5bjGn9`
- Deploy tx: `0xe3bf1f2a217e16ea862a4783de4f9942b46421c3ecf17215236d44995071c389`
- Create market tx: `0x4176dd45e6523dab1df2377e6da84f6668acbc2bef23430b96ce825e60828a18`
- Support TeamA tx: `0xd8ad83117462e17b1020a8c5801133a3367ded4fe741c3d6c8cfa2245660d0c7`
- Pool after support: TeamA `1,000,000,000,000`, draw `0`, TeamB `0`, total `1,000,000,000,000`.

## Notes

- Constructor deployment uses `value: 0` because the constructor is not payable.
- Payable value is sent through `support()`.
- `close_time` and `kickoff` are stored as milliseconds in the dev-chain proof because `env().block_timestamp()` is exposed in milliseconds.
- This proof does not claim Portaldot mainnet deployment.
