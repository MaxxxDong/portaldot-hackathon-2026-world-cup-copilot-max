import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const NETWORK = "portaldot-mainnet";
const DEFAULT_DAPP_BASE_URL = "http://portaldot.maxfugui.top";
const DAPP_BASE_URL = (process.env.PORTALDOT_DAPP_BASE_URL || DEFAULT_DAPP_BASE_URL).replace(/\/+$/, "");
const CONTRACT_ADDRESS = process.env.PORTALDOT_MARKET_CONTRACT_ADDRESS || "";

const seedFile = path.join(ROOT, "data", "matches.initial-mainnet.json");
const championReferenceFile = path.join(ROOT, "data", "worldcup-2026-champion.reference.json");
const webMarketsOutputFile = path.join(ROOT, "apps", "web", "public", "markets.json");
const webChampionOutputFile = path.join(ROOT, "apps", "web", "public", "champion-odds.json");
const extensionMarketsOutputFile = path.join(ROOT, "apps", "extension", "public", "portaldot-markets.json");
const extensionChampionOutputFile = path.join(ROOT, "apps", "extension", "public", "portaldot-champion.json");

function main() {
  if (!fs.existsSync(seedFile)) {
    throw new Error("Missing data/matches.initial-mainnet.json. Run npm run build:reference-data first.");
  }

  const seeds = readJson(seedFile);
  if (!Array.isArray(seeds) || seeds.length < 72) {
    throw new Error(`Expected at least 72 group-stage seeds, found ${Array.isArray(seeds) ? seeds.length : "non-array"}.`);
  }

  const registry = seeds.map((seed, index) => toPortaldotMarket(seed, index + 1));
  writeJson(webMarketsOutputFile, registry);
  writeJson(extensionMarketsOutputFile, registry.map(sanitizeMarketForExtension));

  if (fs.existsSync(championReferenceFile)) {
    const championReference = readJson(championReferenceFile);
    writeJson(webChampionOutputFile, championReference);
    writeJson(extensionChampionOutputFile, sanitizeChampionForExtension(championReference));
  }

  console.log(`Wrote ${registry.length} Portaldot web market(s) to ${webMarketsOutputFile}`);
  console.log(`Wrote ${registry.length} Portaldot extension market(s) to ${extensionMarketsOutputFile}`);
}

main();

function toPortaldotMarket(seed, marketId) {
  const kickoffUtc = toIso(seed.closeTimeUtc);
  const closeTimeUtc = toIso(new Date(new Date(kickoffUtc).getTime() - 5 * 60 * 1000).toISOString());
  const matchId = seed.matchId || `wc-2026-${String(marketId).padStart(3, "0")}`;
  const dappUrl = `${DAPP_BASE_URL}/?matchId=${encodeURIComponent(matchId)}&source=world-cup-copilot`;

  return {
    network: NETWORK,
    contractAddress: CONTRACT_ADDRESS,
    marketId,
    marketStatus: CONTRACT_ADDRESS ? "deployed" : "planned",
    matchId,
    officialMatchNumber: seed.officialMatchNumber,
    teamA: seed.teamA,
    teamB: seed.teamB,
    group: seed.group,
    stage: seed.stage,
    kickoffUtc,
    closeTimeUtc,
    dappUrl,
    regularTimeOnly: seed.regularTimeOnly ?? true,
    settlementSource: seed.settlementSource ?? "FIFA official result",
    referenceProbabilities: seed.referenceProbabilities,
    referenceOddsBps: seed.referenceOddsBps,
    referenceOddsSource: seed.referenceOddsSource
  };
}

function sanitizeMarketForExtension(market) {
  const { referenceOddsSource, ...rest } = market;

  return {
    ...rest,
    sourceName: "Portaldot WorldCupTriMarket contract",
    dataRole: "Portaldot fan-signal pool and market state for analysis, not betting instructions.",
    referenceOddsSource: referenceOddsSource
      ? {
          provider: "External winner-market reference",
          updatedAt: referenceOddsSource.updatedAt,
          method: "Derived reference probabilities for empty-pool display."
        }
      : undefined
  };
}

function sanitizeChampionForExtension(reference) {
  if (!reference || typeof reference !== "object") return reference;

  return {
    ...reference,
    event: reference.event
      ? {
          ...reference.event,
          provider: "External winner-market reference"
        }
      : reference.event
  };
}

function toIso(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid datetime: ${value}`);
  }
  return date.toISOString();
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
}
