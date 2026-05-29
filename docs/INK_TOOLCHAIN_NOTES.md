# ink! Toolchain Notes

This document records the contract toolchain used for the current Portaldot proof.

## Current Contract Baseline

| Item | Value |
| --- | --- |
| Contract path | `contracts/world_cup_tri_market` |
| ink! | `5.1.1` |
| Rust edition | `2021` |
| cargo-contract | `5.0.1` |
| Build environment | Linux Docker container |
| Artifact | `contracts/world_cup_tri_market/target/ink/world_cup_tri_market.contract` |
| Optimized WASM | `contracts/world_cup_tri_market/target/ink/world_cup_tri_market.wasm` |
| Code hash | `0x6376fd920b780476eba096d48a6d396bc615d2b8e4ad62f56e821408b0e21ca8` |

## Verified Commands

Unit tests:

```bash
cargo test
```

Contract build on this machine:

```bash
docker run --rm -v "D:/CodexWS/Portaldot/World-Cup-Portaldot-Copilot:/work" rust:1.91-bookworm bash -lc "export PATH=/usr/local/cargo/bin:$PATH; rustup component add clippy rust-src >/dev/null; cd /work/contracts/world_cup_tri_market; /work/.tmp/cargo-contract-5-linux/bin/cargo-contract contract build --release"
```

Dev-chain proof:

```bash
npm run proof:portaldot
```

## Local Findings

- Windows/MSVC `cargo-contract 5.x` failed while compiling `wasm-opt-sys` / Binaryen.
- The working path is `cargo-contract 5.0.1` inside Linux Docker.
- An earlier `ink! 6` / PolkaVM artifact was rejected by the tested contracts node path with `revive.CodeRejected` and an `unsupported version: 0` parser message.
- The submitted PoC therefore uses `ink! 5.1.1` WASM artifacts and `pallet-contracts` on `substrate-contracts-node 0.42.0-f209befc88c`.
- The constructor is not payable, so deployment must use `value: 0`; payable value is sent through the `support()` message.
- The dev-chain proof uses millisecond timestamps because `env().block_timestamp()` is exposed in milliseconds on the tested node.

## Evidence

Machine-readable proof:

```text
docs/evidence/portaldot-devchain-proof.json
```

Human-readable summary:

```text
docs/PORTALDOT_DEVCHAIN_EVIDENCE.md
```
