import { readFile } from "node:fs/promises";

const manifest = JSON.parse(await readFile("apps/extension/public/manifest.json", "utf8"));
const extensionMarkets = JSON.parse(await readFile("apps/extension/public/portaldot-markets.json", "utf8"));
const extensionChampion = JSON.parse(await readFile("apps/extension/public/portaldot-champion.json", "utf8"));
const webMarkets = JSON.parse(await readFile("apps/web/public/markets.json", "utf8"));
const packageJson = JSON.parse(await readFile("apps/extension/package.json", "utf8"));
const popupApp = await readFile("apps/extension/src/popup/PopupApp.tsx", "utf8");
const sidePanelApp = await readFile("apps/extension/src/side-panel/SidePanelApp.tsx", "utf8");
const marketService = await readFile("apps/extension/src/services/portaldot-market.ts", "utf8");
const background = await readFile("apps/extension/src/background.ts", "utf8");
const providerPresets = await readFile("apps/extension/src/shared/provider-presets.ts", "utf8");

if (manifest.manifest_version !== 3) {
  throw new Error("Extension manifest must use MV3.");
}

if (manifest.name !== "World-Cup-Portaldot-Copilot") {
  throw new Error("Extension manifest name must distinguish the Portaldot fork from the original plugin.");
}

if (manifest.action?.default_title !== "World-Cup-Portaldot-Copilot") {
  throw new Error("Extension toolbar title must distinguish the Portaldot fork from the original plugin.");
}

if (manifest.action?.default_popup !== "popup.html") {
  throw new Error("Extension action must point to popup.html.");
}

if (manifest.side_panel?.default_path !== "side-panel.html") {
  throw new Error("Extension side panel must point to side-panel.html.");
}

if (!Array.isArray(extensionMarkets) || extensionMarkets.length < 10) {
  throw new Error("Extension Portaldot registry must include seeded markets.");
}

if (extensionMarkets.length < 72) {
  throw new Error("Extension Portaldot registry must include all 72 group-stage fixtures.");
}

if (!Array.isArray(extensionChampion.entries) || extensionChampion.entries.length < 32) {
  throw new Error("Extension champion reference registry must include full-tournament team odds.");
}

const webMarketIds = new Set(webMarkets.map((market) => market.matchId));
const missing = extensionMarkets.filter((market) => !webMarketIds.has(market.matchId));
if (missing.length) {
  throw new Error(`Extension registry contains match IDs not found in the Dapp registry: ${missing.map((market) => market.matchId).join(", ")}`);
}

if (extensionMarkets.some((market) => "polymarketQuery" in market)) {
  throw new Error("Extension registry must not carry Polymarket query fields.");
}

for (const market of extensionMarkets) {
  if (market.network !== "portaldot-mainnet") {
    throw new Error(`Unexpected market network for ${market.matchId}: ${market.network}`);
  }

  if (!Number.isInteger(market.marketId) || market.marketId < 1) {
    throw new Error(`Portaldot marketId must be a positive integer for ${market.matchId}`);
  }

  if (!market.kickoffUtc || !market.closeTimeUtc) {
    throw new Error(`Portaldot market must include kickoffUtc and closeTimeUtc for ${market.matchId}`);
  }

  if (!String(market.dappUrl || "").startsWith("http://portaldot.maxfugui.top/?matchId=")) {
    throw new Error(`Portaldot market must include a Dapp URL for ${market.matchId}`);
  }

  if (market.sourceName !== "Portaldot WorldCupTriMarket contract") {
    throw new Error(`Portaldot market sourceName changed unexpectedly for ${market.matchId}`);
  }
}

const hostPermissions = manifest.host_permissions ?? [];
if (!hostPermissions.includes("http://portaldot.maxfugui.top/*")) {
  throw new Error("Extension manifest must allow the configured Dapp host.");
}

if (!hostPermissions.includes("wss://mainnet.portaldot.io/*")) {
  throw new Error("Extension manifest must allow the Portaldot websocket endpoint.");
}

if (hostPermissions.some((permission) => String(permission).includes("xiaomimimo")) || providerPresets.includes("xiaomi")) {
  throw new Error("Xiaomi ASR must not be present in the extension provider presets.");
}

if (hostPermissions.some((permission) => String(permission).includes("polymarket"))) {
  throw new Error("Extension manifest must not request Polymarket host permissions.");
}

if (packageJson.name !== "world-cup-portaldot-copilot-extension") {
  throw new Error("Extension package name changed unexpectedly.");
}

for (const [label, source] of Object.entries({ popupApp, sidePanelApp })) {
  if (!source.includes("searchPortaldotMarketsForMatch")) {
    throw new Error(`${label} must load Portaldot Fan Signal candidates.`);
  }
  if (!source.includes("openPortaldotDappPopup")) {
    throw new Error(`${label} must open Portaldot Dapp intents.`);
  }
  if (source.includes("Polymarket") || source.includes("polymarket")) {
    throw new Error(`${label} must not contain Polymarket UI text or imports.`);
  }
}

if (!marketService.includes("PORTALDOT_LOCAL_MARKET_REGISTRY_PATH")) {
  throw new Error("Portaldot Fan Signal service must read the local Portaldot registry.");
}

if (!marketService.includes("Portaldot WorldCupTriMarket contract")) {
  throw new Error("Portaldot Fan Signal service must expose the Portaldot source name.");
}

if (!background.includes("OPEN_PORTALDOT_DAPP_POPUP") || !background.includes("OPEN_PORTALDOT_DAPP_TAB")) {
  throw new Error("Background worker must handle Portaldot Dapp open routes.");
}

console.log(`Extension check passed: Portaldot registry, ${extensionMarkets.length} market records, ${extensionChampion.entries.length} champion references, MV${manifest.manifest_version}.`);
