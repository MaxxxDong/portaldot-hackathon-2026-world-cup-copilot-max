const portaldotWsUrl = import.meta.env.VITE_PORTALDOT_WS_URL || "wss://mainnet.portaldot.io";
const portaldotContractAddress = import.meta.env.VITE_PORTALDOT_CONTRACT_ADDRESS || "";

export const PORTALDOT_NETWORK = {
  name: "Portaldot Mainnet",
  websocketUrl: portaldotWsUrl,
  ss58Format: 42,
  tokenSymbol: "POT",
  tokenDecimals: 14
} as const;

export const PORTALDOT_MARKET_CONTRACT = {
  address: portaldotContractAddress,
  metadataUrl: "/world-cup-tri-market.contract.json"
} as const;
