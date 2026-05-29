const DEFAULT_WS_URL = "wss://mainnet.portaldot.io";
const wsUrl = process.env.PORTALDOT_WS_URL || DEFAULT_WS_URL;
const TIMEOUT_MS = Number(process.env.PORTALDOT_SMOKE_TIMEOUT_MS || 12000);

if (typeof WebSocket !== "function") {
  console.error("Node.js WebSocket is unavailable. Use Node 22+ or install a websocket client.");
  process.exit(1);
}

const calls = [
  { id: 1, method: "system_chain", params: [] },
  { id: 2, method: "system_name", params: [] },
  { id: 3, method: "system_version", params: [] },
  { id: 4, method: "system_properties", params: [] }
];

function createRpcPayload(call) {
  return JSON.stringify({
    jsonrpc: "2.0",
    id: call.id,
    method: call.method,
    params: call.params
  });
}

function parseProperties(properties) {
  return {
    ss58Format: properties?.ss58Format,
    tokenSymbol: Array.isArray(properties?.tokenSymbol) ? properties.tokenSymbol.join(", ") : properties?.tokenSymbol,
    tokenDecimals: Array.isArray(properties?.tokenDecimals) ? properties.tokenDecimals.join(", ") : properties?.tokenDecimals
  };
}

async function main() {
  const pending = new Map(calls.map((call) => [call.id, call.method]));
  const results = new Map();

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.close();
      reject(new Error(`Portaldot websocket smoke test timed out after ${TIMEOUT_MS}ms`));
    }, TIMEOUT_MS);

    const ws = new WebSocket(wsUrl);

    ws.addEventListener("open", () => {
      for (const call of calls) {
        ws.send(createRpcPayload(call));
      }
    });

    ws.addEventListener("message", (event) => {
      const payload = JSON.parse(String(event.data));
      if (payload.error) {
        clearTimeout(timer);
        ws.close();
        reject(new Error(`${pending.get(payload.id) ?? "unknown"} failed: ${payload.error.message ?? JSON.stringify(payload.error)}`));
        return;
      }

      if (pending.has(payload.id)) {
        results.set(pending.get(payload.id), payload.result);
        pending.delete(payload.id);
      }

      if (pending.size === 0) {
        clearTimeout(timer);
        ws.close();
        resolve();
      }
    });

    ws.addEventListener("error", () => {
      clearTimeout(timer);
      reject(new Error(`Failed to connect to ${wsUrl}`));
    });
  });

  const properties = parseProperties(results.get("system_properties"));
  console.log("Portaldot smoke test OK");
  console.log(`websocket: ${wsUrl}`);
  console.log(`chain: ${results.get("system_chain")}`);
  console.log(`node: ${results.get("system_name")} ${results.get("system_version")}`);
  console.log(`ss58Format: ${properties.ss58Format}`);
  console.log(`tokenSymbol: ${properties.tokenSymbol}`);
  console.log(`tokenDecimals: ${properties.tokenDecimals}`);
}

main().catch((error) => {
  console.error(`Portaldot smoke test failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
