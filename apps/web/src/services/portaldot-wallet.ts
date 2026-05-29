import { web3Accounts, web3Enable, web3FromAddress } from "@polkadot/extension-dapp";

export const PORTALDOT_APP_NAME = "World-Cup-Portaldot-Copilot";

export async function loadInjectedAccounts() {
  const extensions = await web3Enable(PORTALDOT_APP_NAME);

  if (extensions.length === 0) {
    return [];
  }

  return web3Accounts();
}

export async function getSignerForAddress(address: string) {
  const injector = await web3FromAddress(address);
  return injector.signer;
}

