import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ApiPromise, Keyring, WsProvider } from "@polkadot/api";
import { CodePromise, ContractPromise } from "@polkadot/api-contract";
import { cryptoWaitReady } from "@polkadot/util-crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DEFAULT_WS_URL = "ws://127.0.0.1:9944";
const wsUrl = process.env.PORTALDOT_DEVCHAIN_WS || DEFAULT_WS_URL;
const artifactPath = path.join(ROOT_DIR, "contracts", "world_cup_tri_market", "target", "ink", "world_cup_tri_market.contract");
const evidenceDir = path.join(ROOT_DIR, "docs", "evidence");
const evidencePath = path.join(evidenceDir, "portaldot-devchain-proof.json");
const gasLimitSpec = { refTime: "500000000000", proofSize: "1000000" };
const storageDepositLimit = null;
const constructorSelector = "0x9bae9d5e";
const supportAmount = 1_000_000_000_000n;
const demoMarket = {
  matchId: "wc-2026-001-mex-rsa-ms",
  teamA: "Mexico",
  teamB: "South Africa",
  kickoffMs: 1_781_203_200_000,
  closeTimeMs: 1_781_202_900_000
};

function eventToEvidence(record) {
  const { event } = record;
  return {
    section: event.section,
    method: event.method,
    data: event.data.map((item) => (typeof item.toHuman === "function" ? item.toHuman() : item.toString()))
  };
}

function decodeDispatchError(api, dispatchError) {
  if (!dispatchError) {
    return null;
  }

  if (dispatchError.isModule) {
    const decoded = api.registry.findMetaError(dispatchError.asModule);
    return `${decoded.section}.${decoded.name}: ${decoded.docs.join(" ")}`;
  }

  return dispatchError.toString();
}

function extractFee(events) {
  const feeEvent = events.find(({ event }) => event.section === "transactionPayment" && event.method === "TransactionFeePaid");
  if (!feeEvent) {
    return null;
  }

  return {
    who: feeEvent.event.data[0]?.toString(),
    actualFee: feeEvent.event.data[1]?.toString(),
    tip: feeEvent.event.data[2]?.toString()
  };
}

function findInstantiatedAddress(events) {
  const instantiated = events.find((event) => event.section === "contracts" && event.method === "Instantiated");
  return instantiated?.data?.[1] ?? null;
}

async function submitTx(api, tx, signer, label) {
  return new Promise((resolve, reject) => {
    let unsubscribe = null;
    let resolved = false;

    tx.signAndSend(signer, (result) => {
      if (!result.status.isInBlock && !result.status.isFinalized) {
        return;
      }

      if (resolved) {
        return;
      }

      resolved = true;
      const error = decodeDispatchError(api, result.dispatchError);
      const events = result.events ?? [];
      const payload = {
        label,
        signer: signer.address,
        txHash: result.txHash?.toHex?.() ?? tx.hash.toHex(),
        blockHash: result.status.isInBlock ? result.status.asInBlock.toHex() : result.status.asFinalized.toHex(),
        status: result.status.type,
        fee: extractFee(events),
        events: events.map(eventToEvidence)
      };

      if (typeof unsubscribe === "function") {
        unsubscribe();
      }

      if (error) {
        reject(new Error(`${label} failed: ${error}\n${JSON.stringify(payload, null, 2)}`));
        return;
      }

      resolve(payload);
    })
      .then((unsub) => {
        unsubscribe = unsub;
      })
      .catch(reject);
  });
}

async function queryContract(contract, caller, method, gasLimit, args = []) {
  const result = await contract.query[method](caller, { gasLimit, storageDepositLimit }, ...args);
  const error = result.result?.isErr ? result.result.asErr.toString() : null;
  return {
    ok: !error,
    error,
    output: result.output ? result.output.toHuman() : null
  };
}

async function main() {
  await cryptoWaitReady();

    const artifactRaw = await fs.readFile(artifactPath, "utf8");
    const artifact = JSON.parse(artifactRaw);
    const provider = new WsProvider(wsUrl);
    const api = await ApiPromise.create({ provider });
    const gasLimit = api.registry.createType("WeightV2", gasLimitSpec);
  const keyring = new Keyring({ type: "sr25519" });
  const alice = keyring.addFromUri("//Alice");
  const bob = keyring.addFromUri("//Bob");

  try {
    const deploymentSaltHex =
      process.env.PORTALDOT_DEPLOYMENT_SALT_HEX || `0x${Buffer.from(`world-cup-${Date.now()}`).toString("hex")}`;
    const deploymentSalt = deploymentSaltHex === "0x" ? [] : deploymentSaltHex;
    const [chain, nodeName, nodeVersion, properties, header] = await Promise.all([
      api.rpc.system.chain(),
      api.rpc.system.name(),
      api.rpc.system.version(),
      api.rpc.system.properties(),
      api.rpc.chain.getHeader()
    ]);

    const code = new CodePromise(api, artifact, artifact.source.wasm);
    const deployTx = code.tx.new({
      gasLimit,
      storageDepositLimit,
      salt: deploymentSalt,
      value: 0n
    });
    const deployment = await submitTx(api, deployTx, alice, "deploy world_cup_tri_market");
    const contractAddress = findInstantiatedAddress(deployment.events);
    if (!contractAddress) {
      throw new Error("Deployment succeeded but contracts.Instantiated was not found.");
    }

    const contract = new ContractPromise(api, artifact, contractAddress);
    const createTx = contract.tx.createMarket(
      { gasLimit, storageDepositLimit },
      demoMarket.matchId,
      demoMarket.teamA,
      demoMarket.teamB,
      demoMarket.kickoffMs,
      demoMarket.closeTimeMs
    );
    const createMarket = await submitTx(api, createTx, alice, "create demo match market");
    const marketId = 1;
    const marketAfterCreate = await queryContract(contract, alice.address, "getMarket", gasLimit, [marketId]);
    const poolsBeforeSupport = await queryContract(contract, alice.address, "getPools", gasLimit, [marketId]);

    const supportTx = contract.tx.support(
      { gasLimit, storageDepositLimit, value: supportAmount },
      marketId,
      "TeamA"
    );
    const supportTeamA = await submitTx(api, supportTx, bob, "support TeamA from Bob");
    const poolsAfterSupport = await queryContract(contract, alice.address, "getPools", gasLimit, [marketId]);
    const endingHeader = await api.rpc.chain.getHeader();

    const evidence = {
      project: "World-Cup-Portaldot-Copilot",
      generatedAt: new Date().toISOString(),
      rpc: {
        websocket: wsUrl,
        chain: chain.toString(),
        nodeName: nodeName.toString(),
        nodeVersion: nodeVersion.toString(),
        properties: properties.toHuman(),
        startBestBlock: header.number.toString(),
        endBestBlock: endingHeader.number.toString()
      },
      accounts: {
        deployer: { role: "Alice / market owner", address: alice.address },
        supporter: { role: "Bob / TeamA supporter", address: bob.address }
      },
      contract: {
        artifact: path.relative(ROOT_DIR, artifactPath).replaceAll("\\", "/"),
        language: artifact.source?.language,
        compiler: artifact.source?.compiler,
        hash: artifact.source?.hash,
        contractAddress,
        constructorSelector,
        deploymentSalt: deploymentSaltHex
      },
      demoMarket: {
        id: marketId,
        ...demoMarket,
        supportOutcome: "TeamA",
        supportAmountBaseUnits: supportAmount.toString()
      },
      transactions: {
        deployment,
        createMarket,
        supportTeamA
      },
      reads: {
        marketAfterCreate,
        poolsBeforeSupport,
        poolsAfterSupport
      },
      notes: [
        `This is a local/dev contracts proof using substrate-contracts-node on ${wsUrl}.`,
        "It demonstrates the same native-token fee and contract-state evidence pattern required for the PortalDot hackathon submission.",
        "Mainnet Portaldot deployment is not claimed in this evidence file."
      ]
    };

    await fs.mkdir(evidenceDir, { recursive: true });
    await fs.writeFile(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`, "utf8");

    console.log("Portaldot dev-chain proof OK");
    console.log(`websocket: ${wsUrl}`);
    console.log(`contract: ${contractAddress}`);
    console.log(`deploy tx: ${deployment.txHash}`);
    console.log(`create tx: ${createMarket.txHash}`);
    console.log(`support tx: ${supportTeamA.txHash}`);
    console.log(`pools after support: ${JSON.stringify(poolsAfterSupport.output)}`);
    console.log(`evidence: ${path.relative(ROOT_DIR, evidencePath).replaceAll("\\", "/")}`);
  } finally {
    await api.disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
