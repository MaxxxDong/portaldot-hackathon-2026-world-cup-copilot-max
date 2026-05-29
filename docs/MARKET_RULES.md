# Market Rules

## Outcomes

Each match market has exactly three outcomes:

- `TeamA`: Team A wins.
- `TeamB`: Team B wins.
- `Draw`: the match ends in a draw.

The exact match timing rule must be displayed per market before launch. MVP default:

> Result is based on regular time only unless a market explicitly says otherwise.

## Pool Signal

The first Portaldot MVP uses pool totals as fan-signal data:

```text
teamAShare = teamAPool / totalPool
drawShare = drawPool / totalPool
teamBShare = teamBPool / totalPool
```

If `totalPool` is zero, the frontend should display reference placeholders and tell the user that no on-chain support has been recorded yet.

## Caps

Every market should have:

- `maxTotalPool`: maximum total POT accepted by the market.
- `maxUserStake`: maximum total POT a single address can contribute to that market.

These caps should be enforced on-chain before public use.

## Close

Supporting a side is disabled when either:

- the owner closes the market, or
- the current block timestamp reaches `closeTime`.

## Settlement

For MVP, settlement is manual:

- Owner resolves to `TeamA`, `TeamB`, `Draw`, or `Void`.
- Resolution must be based on official match results.
- Non-`Void` resolution requires a nonzero winning pool.
- `Void` refunds each user their original total stake.

Production versions should replace the owner with a multisig and later a verified resolver/oracle.

## External Market Reference

External market data may be shown as:

- reference signal,
- market sentiment,
- comparison against Portaldot pool signal.

External markets must not decide settlement and must not be described as the source of Portaldot on-chain state.
