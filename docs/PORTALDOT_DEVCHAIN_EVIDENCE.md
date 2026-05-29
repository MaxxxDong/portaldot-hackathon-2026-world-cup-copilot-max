# Portaldot Dev-Chain Evidence

This document records the reproducible hosted local/dev-chain proof for the World-Cup-Portaldot-Copilot tri-market contract.

The full machine-readable evidence is stored in:

```text
docs/evidence/portaldot-devchain-proof.json
```

## Scope

This proof demonstrates:

- ink! tri-market contract deployment on a hosted `substrate-contracts-node` dev chain.
- One market creation for `Mexico vs South Africa`.
- One payable `support()` call from Bob into `TeamA`.
- Native-token style fee events and contract state changes.

This proof does not claim Portaldot mainnet contract deployment.

## Runtime

| Field | Value |
| --- | --- |
| WebSocket | `ws://portaldot.maxfugui.top/ws` |
| Chain | `Development` |
| Node | `Substrate Contracts Node 0.42.0-f209befc88c` |
| Proof blocks | `0` to `3` |
| Evidence generated at | `2026-05-29T05:22:19.368Z` |

## Contract Artifact

| Field | Value |
| --- | --- |
| Contract path | `contracts/world_cup_tri_market` |
| Artifact | `contracts/world_cup_tri_market/target/ink/world_cup_tri_market.contract` |
| ink! | `ink! 5.1.1` |
| Compiler | `rustc 1.91.1` |
| Code hash | `0x6376fd920b780476eba096d48a6d396bc615d2b8e4ad62f56e821408b0e21ca8` |
| Contract address | `5EkRCoW33vJ4yh6nn11o9sC7htAtos4bcBmzQGv4Qy5bjGn9` |

## Accounts

| Role | Address |
| --- | --- |
| Alice / market owner | `5GrwvaEF5zXb26Fz9rcQpDWS57CtERHpNehXCPcNoHGKutQY` |
| Bob / TeamA supporter | `5FHneW46xGXgs5mUiveU4sbTyGBzmstUspZC92UhjJM694ty` |

## Transactions

| Step | Signer | Tx Hash | Block Hash | Fee |
| --- | --- | --- | --- | --- |
| Deploy `world_cup_tri_market` | Alice | `0xe3bf1f2a217e16ea862a4783de4f9942b46421c3ecf17215236d44995071c389` | `0x47657429dabaf32b19411ae55a8295a7d8e97870a8520c3df8705163df6b26dc` | `1838354893` |
| Create demo market | Alice | `0x4176dd45e6523dab1df2377e6da84f6668acbc2bef23430b96ce825e60828a18` | `0x6a4fc3c704dd815d243d6ab5bb5a538aae2397a8710e919997962552e4dd5111` | `1255774585` |
| Support TeamA | Bob | `0xd8ad83117462e17b1020a8c5801133a3367ded4fe741c3d6c8cfa2245660d0c7` | `0xe3b4c5ce88f00da6beeda436949743898c00ecb5bd7daf9ea341e93198518412` | `1456031776` |

## State Evidence

The demo market created by the proof script:

| Field | Value |
| --- | --- |
| Market id | `1` |
| Match id | `wc-2026-001-mex-rsa-ms` |
| Team A | `Mexico` |
| Team B | `South Africa` |
| Support outcome | `TeamA` |
| Support amount | `1000000000000` base units |

Pools after Bob's support transaction:

| Pool | Value |
| --- | --- |
| TeamA | `1,000,000,000,000` |
| Draw | `0` |
| TeamB | `0` |
| Total | `1,000,000,000,000` |

## Reproduce

Run against the hosted dev-chain endpoint:

```bash
PORTALDOT_DEVCHAIN_WS=ws://portaldot.maxfugui.top/ws npm run proof:portaldot
```

The script will deploy the contract, create a fresh demo market, submit one support transaction, query the resulting pools, and rewrite `docs/evidence/portaldot-devchain-proof.json`. If `PORTALDOT_DEVCHAIN_WS` is omitted, the script defaults to a local node at `ws://127.0.0.1:9944`.

The script uses an automatic unique deployment salt by default, so it can be re-run on the same dev chain. Set `PORTALDOT_DEPLOYMENT_SALT_HEX=0x` only when you explicitly want deterministic fresh-chain addresses.

## Debug Notes

- The constructor is not payable. The deploy transaction must use `value: 0`; payable value is sent through `support()`.
- The contract uses millisecond timestamps for `close_time` because `env().block_timestamp()` is exposed in milliseconds on this dev chain.
- Earlier `ink! 6` / PolkaVM artifacts were rejected by the tested contracts node path. The submitted PoC uses `ink! 5.1.1` WASM artifacts.
