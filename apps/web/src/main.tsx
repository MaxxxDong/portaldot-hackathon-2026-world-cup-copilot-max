import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { PORTALDOT_MARKET_CONTRACT, PORTALDOT_NETWORK } from "./config/portaldot";
import {
  formatTokenAmount,
  readMarketPools,
  supportMarket,
  type MarketPools,
  type OutcomeIntent
} from "./services/portaldot-contract";
import { getPortaldotApi } from "./services/portaldot-api";
import { getSignerForAddress, loadInjectedAccounts } from "./services/portaldot-wallet";
import "./styles.css";

type MarketSeed = {
  matchId: string;
  marketId?: string;
  marketStatus?: "deployed" | "planned";
  officialMatchNumber?: number;
  teamA: string;
  teamB: string;
  group?: string;
  stage?: string;
  closeTimeUtc?: string;
  settlementSource?: string;
  polymarketQuery?: string;
  referenceProbabilities?: Partial<Record<OutcomeIntent, number>>;
  referenceOddsBps?: Partial<Record<OutcomeIntent, number>>;
  referenceOddsSource?: {
    provider?: string;
    sourceUrl?: string;
    updatedAt?: string;
    method?: string;
  };
};

type InjectedAccount = {
  address: string;
  meta?: {
    name?: string;
    source?: string;
  };
};

type ChainInfo = {
  chain: string;
  nodeName: string;
  nodeVersion: string;
  specName: string;
  specVersion: string;
};

const fallbackMatches: MarketSeed[] = [
  {
    matchId: "wc-2026-001-mex-rsa",
    marketId: "1",
    officialMatchNumber: 1,
    teamA: "Mexico",
    teamB: "South Africa",
    group: "Group A",
    stage: "Group Stage",
    closeTimeUtc: "2026-06-11T19:00:00.000Z",
    settlementSource: "FIFA official result",
    referenceProbabilities: { teamA: 0.774, draw: 0.1891, teamB: 0.0369 },
    referenceOddsBps: { teamA: 12920, draw: 52882, teamB: 271003 }
  },
  {
    matchId: "wc-2026-007-canada-bosnia-and-herzegovina",
    marketId: "2",
    officialMatchNumber: 2,
    teamA: "Canada",
    teamB: "Bosnia & Herzegovina",
    group: "Group B",
    stage: "Group Stage",
    closeTimeUtc: "2026-06-12T19:00:00.000Z",
    settlementSource: "FIFA official result",
    referenceProbabilities: { teamA: 0.525, draw: 0.255, teamB: 0.215 },
    referenceOddsBps: { teamA: 19048, draw: 39216, teamB: 46512 }
  }
];

const outcomeLabels: Record<OutcomeIntent, string> = {
  teamA: "Team A",
  draw: "Draw",
  teamB: "Team B"
};

function formatDate(value?: string) {
  if (!value) return "TBD";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function formatPct(value?: number) {
  if (typeof value !== "number" || Number.isNaN(value)) return "--";
  return `${(value * 100).toFixed(1)}%`;
}

function formatOdds(value?: number) {
  if (typeof value !== "number" || Number.isNaN(value) || value <= 0) return "--";
  return `${(value / 10000).toFixed(2)}x`;
}

function shortenAddress(address: string) {
  if (address.length <= 14) return address;
  return `${address.slice(0, 8)}...${address.slice(-6)}`;
}

function readIntentFromUrl(): OutcomeIntent | null {
  const value = new URLSearchParams(window.location.search).get("outcome");
  if (value === "teamA" || value === "draw" || value === "teamB") return value;
  return null;
}

function readMatchIdFromUrl() {
  return new URLSearchParams(window.location.search).get("matchId") || undefined;
}

async function loadMarkets(): Promise<MarketSeed[]> {
  const response = await fetch("/markets.json", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Market registry failed with HTTP ${response.status}`);
  }

  const data = (await response.json()) as MarketSeed[];
  return Array.isArray(data) && data.length > 0 ? data : fallbackMatches;
}

function getSelectedMarket(markets: MarketSeed[], urlMatchId?: string) {
  if (urlMatchId) {
    const exact = markets.find((market) => market.matchId === urlMatchId || market.marketId === urlMatchId);
    if (exact) return exact;
  }

  const nextOpen = markets.find((market) => {
    if (!market.closeTimeUtc) return false;
    return new Date(market.closeTimeUtc).getTime() > Date.now();
  });

  return nextOpen ?? markets[0] ?? fallbackMatches[0];
}

function getPoolValue(pools: MarketPools | null, intent: OutcomeIntent) {
  if (!pools) return 0n;
  if (intent === "teamA") return pools.teamA;
  if (intent === "teamB") return pools.teamB;
  return pools.draw;
}

function getDisplayedProbability(pools: MarketPools | null, market: MarketSeed, intent: OutcomeIntent) {
  if (pools && pools.total > 0n) {
    return Number((getPoolValue(pools, intent) * 10000n) / pools.total) / 10000;
  }

  return market.referenceProbabilities?.[intent];
}

function getDisplayedOdds(pools: MarketPools | null, market: MarketSeed, intent: OutcomeIntent) {
  const poolValue = getPoolValue(pools, intent);
  if (pools && pools.total > 0n && poolValue > 0n) {
    return Number((pools.total * 10000n) / poolValue);
  }

  return market.referenceOddsBps?.[intent];
}

function getDisplayedTail(pools: MarketPools | null, market: MarketSeed, intent: OutcomeIntent) {
  if (pools) {
    return `${formatTokenAmount(getPoolValue(pools, intent))} ${PORTALDOT_NETWORK.tokenSymbol}`;
  }

  return formatOdds(market.referenceOddsBps?.[intent]);
}

function App() {
  const [chainInfo, setChainInfo] = useState<ChainInfo | null>(null);
  const [chainStatus, setChainStatus] = useState("Connecting to Portaldot RPC...");
  const [walletStatus, setWalletStatus] = useState("Wallet not connected");
  const [accounts, setAccounts] = useState<InjectedAccount[]>([]);
  const [selectedAccount, setSelectedAccount] = useState("");
  const [markets, setMarkets] = useState<MarketSeed[]>(fallbackMatches);
  const [registryStatus, setRegistryStatus] = useState("Loading local market registry...");
  const [selectedIntent, setSelectedIntent] = useState<OutcomeIntent>(readIntentFromUrl() ?? "teamA");
  const [selectedMatchId, setSelectedMatchId] = useState(readMatchIdFromUrl());
  const [pools, setPools] = useState<MarketPools | null>(null);
  const [contractStatus, setContractStatus] = useState("Contract deployment pending");
  const [supportAmount, setSupportAmount] = useState("0.01");
  const [txStatus, setTxStatus] = useState("No transaction submitted");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedMarket = useMemo(() => getSelectedMarket(markets, selectedMatchId), [markets, selectedMatchId]);
  const isContractReady = PORTALDOT_MARKET_CONTRACT.address.trim().length > 0;

  useEffect(() => {
    let cancelled = false;

    getPortaldotApi()
      .then(async (api) => {
        const [chain, nodeName, nodeVersion] = await Promise.all([
          api.rpc.system.chain(),
          api.rpc.system.name(),
          api.rpc.system.version()
        ]);

        if (cancelled) return;
        setChainInfo({
          chain: chain.toString(),
          nodeName: nodeName.toString(),
          nodeVersion: nodeVersion.toString(),
          specName: api.runtimeVersion.specName.toString(),
          specVersion: api.runtimeVersion.specVersion.toString()
        });
        setChainStatus("Connected");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setChainStatus(error instanceof Error ? error.message : "Portaldot RPC connection failed");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (!isContractReady) {
      setPools(null);
      setContractStatus("Contract deployment pending");
      return;
    }

    if (!selectedMarket.marketId) {
      setPools(null);
      setContractStatus("Selected market has no on-chain id");
      return;
    }

    if (!selectedAccount) {
      setPools(null);
      setContractStatus("Connect wallet to read live Portaldot pools");
      return;
    }

    setContractStatus("Reading live Portaldot pools...");
    getPortaldotApi()
      .then((api) => readMarketPools(api, selectedAccount, selectedMarket.marketId!))
      .then((nextPools) => {
        if (cancelled) return;
        setPools(nextPools);
        setContractStatus("Live pool loaded");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setPools(null);
        setContractStatus(error instanceof Error ? error.message : "Could not read Portaldot pools");
      });

    return () => {
      cancelled = true;
    };
  }, [isContractReady, selectedAccount, selectedMarket.marketId]);

  useEffect(() => {
    let cancelled = false;

    loadMarkets()
      .then((nextMarkets) => {
        if (cancelled) return;
        setMarkets(nextMarkets);
        setRegistryStatus(`Loaded ${nextMarkets.length} market seed(s)`);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setMarkets(fallbackMatches);
        setRegistryStatus(error instanceof Error ? `${error.message}; using fallback seeds` : "Using fallback seeds");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function connectWallet() {
    setWalletStatus("Requesting wallet access...");
    try {
      const nextAccounts = (await loadInjectedAccounts()) as InjectedAccount[];
      setAccounts(nextAccounts);

      if (nextAccounts.length === 0) {
        setWalletStatus("No injected Polkadot wallet account found");
        setSelectedAccount("");
        return;
      }

      setSelectedAccount(nextAccounts[0].address);
      setWalletStatus(`Connected ${nextAccounts.length} account(s)`);
    } catch (error) {
      setWalletStatus(error instanceof Error ? error.message : "Wallet connection failed");
    }
  }

  async function submitSupport() {
    if (!selectedAccount || !selectedMarket.marketId) return;

    setIsSubmitting(true);
    setTxStatus("Preparing wallet transaction...");
    try {
      const [api, signer] = await Promise.all([getPortaldotApi(), getSignerForAddress(selectedAccount)]);
      const result = await supportMarket({
        api,
        account: selectedAccount,
        signer,
        marketId: selectedMarket.marketId,
        outcome: selectedIntent,
        amount: supportAmount
      });
      setTxStatus(`Submitted: ${result}`);
      const nextPools = await readMarketPools(api, selectedAccount, selectedMarket.marketId);
      setPools(nextPools);
      setContractStatus("Live pool refreshed");
    } catch (error) {
      setTxStatus(error instanceof Error ? error.message : "Transaction failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  const selectedPool = getPoolValue(pools, selectedIntent);
  const selectedProbability = getDisplayedProbability(pools, selectedMarket, selectedIntent);
  const selectedOdds = getDisplayedOdds(pools, selectedMarket, selectedIntent);
  const outcomeOptions: OutcomeIntent[] = ["teamA", "draw", "teamB"];

  return (
    <main className="shell">
      <section className="hero">
        <div className="hero-copy">
          <span>World-Cup-Portaldot-Copilot</span>
          <h1>AI match context with Portaldot fan signals.</h1>
          <p>
            This Dapp is the Portaldot companion surface for the Chrome extension. It connects to Portaldot mainnet,
            reads local World Cup market seeds, and prepares the wallet flow for on-chain Team A / Draw / Team B
            signals.
          </p>
        </div>

        <aside className="status-card">
          <strong>{PORTALDOT_NETWORK.name}</strong>
          <span>{PORTALDOT_NETWORK.websocketUrl}</span>
          <span>
            {PORTALDOT_NETWORK.tokenSymbol} · {PORTALDOT_NETWORK.tokenDecimals} decimals · ss58{" "}
            {PORTALDOT_NETWORK.ss58Format}
          </span>
          <div className="status-actions">
            <button type="button" onClick={connectWallet}>
              Connect Wallet
            </button>
            <button type="button" disabled={!isContractReady}>
              {isContractReady ? "Contract Ready" : "Deploy Pending"}
            </button>
          </div>
        </aside>
      </section>

      <section className="control-strip">
        <label>
          Match
          <select
            value={selectedMarket.matchId}
            onChange={(event) => {
              const target = event.target.value;
              const nextUrl = new URL(window.location.href);
              nextUrl.searchParams.set("matchId", target);
              window.history.replaceState(null, "", nextUrl);
              setSelectedMatchId(target);
            }}
          >
            {markets.map((market) => (
              <option key={market.matchId} value={market.matchId}>
                {market.officialMatchNumber ? `#${market.officialMatchNumber} · ` : ""}
                {market.teamA} vs {market.teamB}
              </option>
            ))}
          </select>
        </label>
        <label>
          Wallet account
          <select
            disabled={accounts.length === 0}
            value={selectedAccount}
            onChange={(event) => setSelectedAccount(event.target.value)}
          >
            {accounts.length === 0 ? (
              <option value="">Connect wallet first</option>
            ) : (
              accounts.map((account) => (
                <option key={account.address} value={account.address}>
                  {account.meta?.name || "Account"} · {shortenAddress(account.address)}
                </option>
              ))
            )}
          </select>
        </label>
        <button type="button" onClick={() => window.location.reload()}>
          Refresh
        </button>
      </section>

      <section className="risk-panel">
        <strong>Current scope</strong>
        <span>
          Wallet and chain connection are active in this phase. Contract reads and support transactions will be wired
          after the Portaldot ink! contract address and metadata are exported.
        </span>
      </section>

      <section className="market-layout">
        <article className="market-panel">
          <div className="market-heading">
            <span>{selectedMarket.group || "World Cup 2026"}</span>
            <h2>
              {selectedMarket.teamA} vs {selectedMarket.teamB}
            </h2>
            <p>
              {selectedMarket.stage || "Match"} · closes {formatDate(selectedMarket.closeTimeUtc)} ·{" "}
              {selectedMarket.settlementSource || "FIFA official result"}
            </p>
          </div>

          <div className="metrics">
            <div className="metric">
              <span>Registry</span>
              <strong>{selectedMarket.marketId ? `Market ${selectedMarket.marketId}` : "Seed only"}</strong>
            </div>
            <div className="metric">
              <span>Selected signal</span>
              <strong>{outcomeLabels[selectedIntent]}</strong>
            </div>
            <div className="metric">
              <span>{pools && pools.total > 0n ? "Pool share" : "Reference probability"}</span>
              <strong>{formatPct(selectedProbability)}</strong>
            </div>
            <div className="metric">
              <span>{pools && pools.total > 0n ? "Live pool" : "Reference odds"}</span>
              <strong>{pools ? `${formatTokenAmount(selectedPool)} ${PORTALDOT_NETWORK.tokenSymbol}` : formatOdds(selectedOdds)}</strong>
            </div>
          </div>

          <div className="outcome-grid">
            {outcomeOptions.map((intent) => {
              const isSelected = selectedIntent === intent;
              const label =
                intent === "teamA" ? selectedMarket.teamA : intent === "teamB" ? selectedMarket.teamB : "Draw";

              return (
                <button
                  key={intent}
                  className={`outcome-button${isSelected ? " selected" : ""}`}
                  type="button"
                  onClick={() => setSelectedIntent(intent)}
                >
                  <small>{outcomeLabels[intent]}</small>
                  <strong>{formatPct(getDisplayedProbability(pools, selectedMarket, intent))}</strong>
                  <small>
                    {label} · {getDisplayedTail(pools, selectedMarket, intent)}
                  </small>
                </button>
              );
            })}
          </div>

          <div className="buy-box">
            <label>
              Support amount ({PORTALDOT_NETWORK.tokenSymbol})
              <input value={supportAmount} onChange={(event) => setSupportAmount(event.target.value)} inputMode="decimal" />
            </label>
            <button type="button" disabled={!isContractReady || !selectedAccount || isSubmitting} onClick={submitSupport}>
              {isSubmitting ? "Submitting..." : "Support on Portaldot"}
            </button>
          </div>

          <p className="intent-note">
            {isContractReady
              ? contractStatus
              : "These values are currently reference signals from the local registry. Once the ink! contract is deployed, this panel will read live Portaldot pools and submit support transactions through the connected wallet."}
          </p>
        </article>

        <aside className="side-panel">
          <h3>Connection</h3>
          <dl>
            <div>
              <dt>RPC</dt>
              <dd>{chainStatus}</dd>
            </div>
            <div>
              <dt>Chain</dt>
              <dd>{chainInfo ? `${chainInfo.chain} · ${chainInfo.specName} ${chainInfo.specVersion}` : "Pending"}</dd>
            </div>
            <div>
              <dt>Node</dt>
              <dd>{chainInfo ? `${chainInfo.nodeName} ${chainInfo.nodeVersion}` : "Pending"}</dd>
            </div>
            <div>
              <dt>Wallet</dt>
              <dd>{walletStatus}</dd>
            </div>
            <div>
              <dt>Contract</dt>
              <dd>{isContractReady ? PORTALDOT_MARKET_CONTRACT.address : "Deployment pending"}</dd>
            </div>
            <div>
              <dt>Transaction</dt>
              <dd>{txStatus}</dd>
            </div>
          </dl>
        </aside>
      </section>

      <section className="reference-grid">
        <article className="reference-panel">
          <div className="section-title">
            <span>Registry</span>
            <h3>Market Seeds</h3>
          </div>
          <div className="reference-list">
            <div className="reference-item">
              <strong>{registryStatus}</strong>
              <small>Loaded from /markets.json with fallback seeds for local development.</small>
            </div>
            <div className="reference-item">
              <strong>{markets.length}</strong>
              <small>match seed(s) available for this Dapp shell.</small>
            </div>
          </div>
        </article>

        <article className="reference-panel">
          <div className="section-title">
            <span>Reference</span>
            <h3>Signal Source</h3>
          </div>
          <div className="reference-item">
            <strong>{selectedMarket.referenceOddsSource?.provider || "Local registry"}</strong>
            <small>{selectedMarket.referenceOddsSource?.method || "Reference probabilities are not chain data yet."}</small>
            {selectedMarket.referenceOddsSource?.sourceUrl ? (
              <a href={selectedMarket.referenceOddsSource.sourceUrl} target="_blank" rel="noreferrer">
                Open source reference
              </a>
            ) : null}
          </div>
        </article>

        <article className="reference-panel">
          <div className="section-title">
            <span>Next</span>
            <h3>Contract Wiring</h3>
          </div>
          <div className="empty-state">
            Next task connects the exported ink! metadata and Portaldot contract address, then enables read and support
            calls.
          </div>
        </article>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
