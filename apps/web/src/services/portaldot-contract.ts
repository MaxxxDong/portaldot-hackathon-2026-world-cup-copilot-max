import type { ApiPromise } from "@polkadot/api";
import { ContractPromise } from "@polkadot/api-contract";
import type { Signer } from "@polkadot/api/types";
import type { WeightV2 } from "@polkadot/types/interfaces";
import { PORTALDOT_MARKET_CONTRACT, PORTALDOT_NETWORK } from "../config/portaldot";

export type OutcomeIntent = "teamA" | "draw" | "teamB";

export type MarketPools = {
  teamA: bigint;
  draw: bigint;
  teamB: bigint;
  total: bigint;
};

export async function loadContractMetadata(): Promise<Record<string, unknown>> {
  const response = await fetch(PORTALDOT_MARKET_CONTRACT.metadataUrl, { cache: "no-store" });

  if (!response.ok) {
    throw new Error(`Could not load contract metadata: HTTP ${response.status}`);
  }

  return response.json() as Promise<Record<string, unknown>>;
}

export async function createMarketContract(api: ApiPromise): Promise<ContractPromise> {
  if (!PORTALDOT_MARKET_CONTRACT.address) {
    throw new Error("Portaldot contract address is not configured.");
  }

  const metadata = await loadContractMetadata();
  return new ContractPromise(api, metadata, PORTALDOT_MARKET_CONTRACT.address);
}

export async function readMarketPools(api: ApiPromise, caller: string, marketId: string | number): Promise<MarketPools> {
  const contract = await createMarketContract(api);
  const result = await contract.query.getPools(caller, { gasLimit: defaultGasLimit(api), storageDepositLimit: null }, Number(marketId));

  if (result.result.isErr) {
    throw new Error(result.result.asErr.toString());
  }

  return normalizePools(unwrapOutput(result.output));
}

export async function supportMarket(params: {
  api: ApiPromise;
  account: string;
  signer: Signer;
  marketId: string | number;
  outcome: OutcomeIntent;
  amount: string;
}): Promise<string> {
  const contract = await createMarketContract(params.api);
  const value = parseTokenAmount(params.amount);

  if (value <= 0n) {
    throw new Error("Amount must be greater than 0.");
  }

  return new Promise((resolve, reject) => {
    let finished = false;
    let unsubscribe: (() => void) | undefined;

    const finish = (callback: () => void) => {
      if (finished) return;
      finished = true;
      unsubscribe?.();
      callback();
    };

    contract.tx
      .support(
        { gasLimit: defaultGasLimit(params.api), storageDepositLimit: null, value },
        Number(params.marketId),
        toContractOutcome(params.outcome)
      )
      .signAndSend(params.account, { signer: params.signer }, (result) => {
        if (result.status.isInBlock || result.status.isFinalized) {
          finish(() => resolve(result.status.toString()));
        }

        if (result.dispatchError) {
          finish(() => reject(new Error(result.dispatchError!.toString())));
        }
      })
      .then((nextUnsubscribe) => {
        unsubscribe = nextUnsubscribe;
        if (finished) unsubscribe();
      })
      .catch(reject);
  });
}

export function parseTokenAmount(value: string): bigint {
  const normalized = value.trim();
  if (!/^\d+(\.\d+)?$/.test(normalized)) return 0n;

  const [whole, fraction = ""] = normalized.split(".");
  const decimals = PORTALDOT_NETWORK.tokenDecimals;
  const paddedFraction = fraction.padEnd(decimals, "0").slice(0, decimals);
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(paddedFraction || "0");
}

export function formatTokenAmount(value: bigint): string {
  const decimals = PORTALDOT_NETWORK.tokenDecimals;
  const base = 10n ** BigInt(decimals);
  const whole = value / base;
  const fraction = value % base;
  const fractionText = fraction.toString().padStart(decimals, "0").replace(/0+$/, "");
  return fractionText ? `${whole}.${fractionText.slice(0, 4)}` : whole.toString();
}

function defaultGasLimit(api: ApiPromise): WeightV2 {
  return api.registry.createType("WeightV2", {
    refTime: 50_000_000_000n,
    proofSize: 1_000_000n
  }) as unknown as WeightV2;
}

function toContractOutcome(outcome: OutcomeIntent) {
  if (outcome === "teamA") return "TeamA";
  if (outcome === "teamB") return "TeamB";
  return "Draw";
}

function unwrapOutput(output: unknown): unknown {
  const value = output && typeof output === "object" && "toJSON" in output ? (output as { toJSON: () => unknown }).toJSON() : output;

  if (value && typeof value === "object" && "ok" in value) {
    return (value as { ok: unknown }).ok;
  }

  if (value && typeof value === "object" && "Ok" in value) {
    return (value as { Ok: unknown }).Ok;
  }

  return value;
}

function normalizePools(value: unknown): MarketPools {
  const record = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    teamA: toBigInt(record.teamA ?? record.team_a),
    draw: toBigInt(record.draw),
    teamB: toBigInt(record.teamB ?? record.team_b),
    total: toBigInt(record.total)
  };
}

function toBigInt(value: unknown): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number") return BigInt(Math.trunc(value));
  if (typeof value === "string") {
    if (value.startsWith("0x")) return BigInt(value);
    if (/^\d+$/.test(value)) return BigInt(value);
  }

  return 0n;
}
