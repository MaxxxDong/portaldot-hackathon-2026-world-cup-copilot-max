import { ApiPromise, WsProvider } from "@polkadot/api";
import { PORTALDOT_NETWORK } from "../config/portaldot";

let apiPromise: Promise<ApiPromise> | undefined;

export function getPortaldotApi(): Promise<ApiPromise> {
  if (!apiPromise) {
    const provider = new WsProvider(PORTALDOT_NETWORK.websocketUrl);
    apiPromise = ApiPromise.create({ provider });
  }

  return apiPromise;
}

