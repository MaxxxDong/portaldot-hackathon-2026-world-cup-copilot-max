import type { MarketCandidate, WorldCupMatch } from "../shared/types";
import { readCache, writeCache } from "./cache";

const PORTALDOT_DAPP_BASE_URL = "http://portaldot.maxfugui.top/";
const PORTALDOT_REMOTE_MARKET_REGISTRY_URL = `${PORTALDOT_DAPP_BASE_URL}markets.json`;
const PORTALDOT_REMOTE_CHAMPION_REGISTRY_URL = `${PORTALDOT_DAPP_BASE_URL}champion-odds.json`;
const PORTALDOT_LOCAL_MARKET_REGISTRY_PATH = "portaldot-markets.json";
const PORTALDOT_LOCAL_CHAMPION_REGISTRY_PATH = "portaldot-champion.json";
const PORTALDOT_SOURCE_NAME = "Portaldot WorldCupTriMarket contract";
const PORTALDOT_DATA_ROLE = "Portaldot fan-signal pool and market state for analysis, not betting instructions.";
const MARKET_REGISTRY_TTL_MS = 5 * 60 * 1000;

void PORTALDOT_SOURCE_NAME;
void PORTALDOT_DATA_ROLE;

type OutcomeIntent = "teamA" | "draw" | "teamB";

interface PortaldotMarketRegistryItem {
  network?: string;
  contractAddress?: string;
  marketId?: string | number;
  marketStatus?: "deployed" | "planned";
  matchId: string;
  officialMatchNumber?: number;
  teamA: string;
  teamB: string;
  group?: string;
  stage?: string;
  kickoffUtc?: string;
  closeTimeUtc?: string;
  dappUrl?: string;
  regularTimeOnly?: boolean;
  settlementSource?: string;
  referenceProbabilities?: Partial<Record<OutcomeIntent, number>>;
  referenceOddsBps?: Partial<Record<OutcomeIntent, number>>;
}

interface PortaldotChampionReferenceItem {
  team: string;
  probability: number;
  oddsBps: number;
}

export async function searchPortaldotMarketsForMatch(match?: WorldCupMatch): Promise<MarketCandidate[]> {
  if (!match) return [];
  const [registry, championReferences] = await Promise.all([
    loadPortaldotMarketRegistry(),
    loadPortaldotChampionReferences()
  ]);
  const market = findRegistryMarket(match, registry);

  return [
    ...(market ? buildOutcomeCandidates(match, market) : []),
    ...buildChampionCandidates(championReferences)
  ];
}

export function buildPortaldotDappUrl(matchOrMarket?: WorldCupMatch | MarketCandidate, outcome?: OutcomeIntent): string {
  const url = new URL(PORTALDOT_DAPP_BASE_URL);
  const matchId = isMarketCandidate(matchOrMarket) ? matchOrMarket.slug : matchOrMarket?.id;
  const outcomeIntent = outcome ?? (isMarketCandidate(matchOrMarket) ? matchOrMarket.outcomeIntent : undefined);
  if (matchId) url.searchParams.set("matchId", matchId);
  if (outcomeIntent) url.searchParams.set("outcome", outcomeIntent);
  url.searchParams.set("source", "world-cup-copilot");
  return url.toString();
}

export function buildPortaldotDappUrlForMarket(market: MarketCandidate): string {
  return market.officialUrl || buildPortaldotDappUrl(market, market.outcomeIntent);
}

async function loadPortaldotMarketRegistry(): Promise<PortaldotMarketRegistryItem[]> {
  const cached = await readCache<PortaldotMarketRegistryItem[]>("portaldot:market-registry");
  if (cached) return cached;
  const stale = await readCache<PortaldotMarketRegistryItem[]>("portaldot:market-registry", { allowExpired: true });

  const urls = [PORTALDOT_REMOTE_MARKET_REGISTRY_URL, getLocalRegistryUrl()];
  for (const url of urls.filter(Boolean)) {
    try {
      const response = await fetch(url);
      if (!response.ok) continue;
      const registry = normalizeRegistry(await response.json());
      await writeCache("portaldot:market-registry", registry, MARKET_REGISTRY_TTL_MS);
      return registry;
    } catch {
      // Try the next registry source.
    }
  }

  return stale ?? [];
}

async function loadPortaldotChampionReferences(): Promise<PortaldotChampionReferenceItem[]> {
  const cached = await readCache<PortaldotChampionReferenceItem[]>("portaldot:champion-registry");
  if (cached) return cached;
  const stale = await readCache<PortaldotChampionReferenceItem[]>("portaldot:champion-registry", { allowExpired: true });

  const urls = [PORTALDOT_REMOTE_CHAMPION_REGISTRY_URL, getLocalChampionRegistryUrl()];
  for (const url of urls.filter(Boolean)) {
    try {
      const response = await fetch(url);
      if (!response.ok) continue;
      const registry = normalizeChampionReferences(await response.json());
      await writeCache("portaldot:champion-registry", registry, MARKET_REGISTRY_TTL_MS);
      return registry;
    } catch {
      // Try the next champion registry source.
    }
  }

  return stale ?? [];
}

function buildOutcomeCandidates(match: WorldCupMatch, market: PortaldotMarketRegistryItem): MarketCandidate[] {
  return [
    buildOutcomeCandidate(match, market, "teamA", market.teamA, `${market.teamA} wins in regular time`),
    buildOutcomeCandidate(match, market, "draw", "Draw", "Draw in regular time"),
    buildOutcomeCandidate(match, market, "teamB", market.teamB, `${market.teamB} wins in regular time`)
  ];
}

function buildOutcomeCandidate(
  match: WorldCupMatch,
  market: PortaldotMarketRegistryItem,
  outcomeIntent: OutcomeIntent,
  outcomeLabel: string,
  title: string
): MarketCandidate {
  const reference = getReferenceOutcome(market, outcomeIntent);
  const marketId = market.marketId === undefined ? undefined : String(market.marketId);
  const canOpenOrders = Boolean(marketId && market.contractAddress);
  const payoutMultiple = reference?.oddsBps ? reference.oddsBps / 10_000 : undefined;
  const impliedProbability = reference?.probability;

  return {
    id: `portaldot:${marketId ?? market.matchId}:${outcomeIntent}`,
    provider: "Portaldot",
    marketId,
    outcomeIntent,
    oddsSource: "reference",
    contractAddress: market.contractAddress,
    slug: market.matchId,
    eventSlug: `${market.matchId}:${outcomeIntent}`,
    eventTitle: `${market.teamA} vs ${market.teamB}`,
    title,
    description: [
      `${market.teamA} vs ${market.teamB}`,
      market.group,
      market.stage,
      canOpenOrders ? "Portaldot on-chain fan-signal market" : "Reference signal before Portaldot deployment",
      market.regularTimeOnly ? "regular time only" : undefined,
      `Outcome: ${outcomeLabel}`
    ].filter(Boolean).join(" · "),
    active: true,
    closed: false,
    acceptingOrders: canOpenOrders,
    enableOrderBook: canOpenOrders,
    outcomes: ["Team A", "Draw", "Team B"],
    yesPrice: impliedProbability,
    referenceProbability: impliedProbability,
    payoutMultiple,
    closeTimeUtc: market.closeTimeUtc ?? match.kickoffUtc,
    settlementSource: market.settlementSource ?? "FIFA official result",
    officialUrl: buildPortaldotDappUrlForMatchId(market.matchId, outcomeIntent)
  };
}

function buildChampionCandidates(references: PortaldotChampionReferenceItem[]): MarketCandidate[] {
  return references.slice(0, 12).map((reference) => ({
    id: `portaldot:champion:${normalizeComparableText(reference.team).replace(/\s+/g, "-")}`,
    provider: "Portaldot",
    oddsSource: "reference",
    slug: `champion:${reference.team}`,
    eventSlug: "2026-world-cup-champion-reference",
    eventTitle: "2026 World Cup champion",
    title: `${reference.team} wins 2026 World Cup`,
    description: "World Cup champion reference signal · Portaldot champion market is a separate contract phase",
    active: true,
    closed: false,
    acceptingOrders: false,
    enableOrderBook: false,
    outcomes: ["Yes", "No"],
    yesPrice: reference.probability,
    referenceProbability: reference.probability,
    payoutMultiple: reference.oddsBps / 10_000,
    officialUrl: buildPortaldotChampionDappUrl(reference.team)
  }));
}

function findRegistryMarket(
  match: WorldCupMatch,
  registry: PortaldotMarketRegistryItem[]
): PortaldotMarketRegistryItem | undefined {
  return (
    registry.find((market) => market.matchId === match.id) ??
    registry.find((market) => sameTeams(market, match))
  );
}

function sameTeams(market: PortaldotMarketRegistryItem, match: WorldCupMatch): boolean {
  const marketTeams = [market.teamA, market.teamB].map(normalizeComparableText).sort().join("|");
  const matchTeams = [match.team1, match.team2].map(normalizeComparableText).sort().join("|");
  return marketTeams === matchTeams;
}

function normalizeRegistry(value: unknown): PortaldotMarketRegistryItem[] {
  return Array.isArray(value)
    ? value
        .map((item) => item as Partial<PortaldotMarketRegistryItem>)
        .filter((item) => item.matchId && item.teamA && item.teamB)
        .map((item) => ({
          ...item,
          network: item.network ?? "portaldot-mainnet",
          matchId: String(item.matchId),
          marketId: item.marketId === undefined ? undefined : String(item.marketId),
          teamA: String(item.teamA),
          teamB: String(item.teamB),
          contractAddress: item.contractAddress ? String(item.contractAddress) : undefined,
          referenceProbabilities: normalizeReferenceRecord(item.referenceProbabilities),
          referenceOddsBps: normalizeReferenceRecord(item.referenceOddsBps)
        }))
    : [];
}

function normalizeChampionReferences(value: unknown): PortaldotChampionReferenceItem[] {
  const entries = Array.isArray(value)
    ? value
    : typeof value === "object" && value !== null && Array.isArray((value as { entries?: unknown[] }).entries)
      ? (value as { entries: unknown[] }).entries
      : [];

  return entries
    .map((item) => item as Partial<PortaldotChampionReferenceItem>)
    .filter((item) => item.team && Number.isFinite(Number(item.probability)) && Number.isFinite(Number(item.oddsBps)))
    .map((item) => ({
      team: String(item.team),
      probability: Number(item.probability),
      oddsBps: Number(item.oddsBps)
    }));
}

function normalizeReferenceRecord(value: unknown): Partial<Record<OutcomeIntent, number>> | undefined {
  if (!value || typeof value !== "object") return undefined;
  const record = value as Partial<Record<OutcomeIntent, unknown>>;
  return {
    teamA: numberOrUndefined(record.teamA),
    draw: numberOrUndefined(record.draw),
    teamB: numberOrUndefined(record.teamB)
  };
}

function getReferenceOutcome(
  market: PortaldotMarketRegistryItem,
  outcome: OutcomeIntent
): { probability?: number; oddsBps?: number } | undefined {
  const probability = market.referenceProbabilities?.[outcome];
  const oddsBps = market.referenceOddsBps?.[outcome];
  if (probability === undefined && oddsBps === undefined) return undefined;
  return { probability, oddsBps };
}

function numberOrUndefined(value: unknown): number | undefined {
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function getLocalRegistryUrl(): string {
  if (typeof chrome !== "undefined" && chrome.runtime?.getURL) {
    return chrome.runtime.getURL(PORTALDOT_LOCAL_MARKET_REGISTRY_PATH);
  }
  return `/${PORTALDOT_LOCAL_MARKET_REGISTRY_PATH}`;
}

function getLocalChampionRegistryUrl(): string {
  if (typeof chrome !== "undefined" && chrome.runtime?.getURL) {
    return chrome.runtime.getURL(PORTALDOT_LOCAL_CHAMPION_REGISTRY_PATH);
  }
  return `/${PORTALDOT_LOCAL_CHAMPION_REGISTRY_PATH}`;
}

function normalizeComparableText(value: string): string {
  const normalized = value
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
  if (normalized === "usa" || normalized === "u s" || normalized === "u s a" || normalized === "usmnt") {
    return "united states";
  }
  return normalized;
}

function isMarketCandidate(value?: WorldCupMatch | MarketCandidate): value is MarketCandidate {
  return Boolean(value && "officialUrl" in value);
}

function buildPortaldotDappUrlForMatchId(matchId: string, outcome?: OutcomeIntent): string {
  const url = new URL(PORTALDOT_DAPP_BASE_URL);
  url.searchParams.set("matchId", matchId);
  if (outcome) url.searchParams.set("outcome", outcome);
  url.searchParams.set("source", "world-cup-copilot");
  return url.toString();
}

function buildPortaldotChampionDappUrl(team: string): string {
  const url = new URL(PORTALDOT_DAPP_BASE_URL);
  url.searchParams.set("view", "champion");
  url.searchParams.set("team", team);
  url.searchParams.set("source", "world-cup-copilot");
  return url.toString();
}
