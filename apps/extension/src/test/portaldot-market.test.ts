import { afterEach, describe, expect, it, vi } from "vitest";
import { clearCache } from "../services/cache";
import {
  buildPortaldotDappUrl,
  searchPortaldotMarketsForMatch
} from "../services/portaldot-market";
import { worldCupMatches2026 } from "../data/worldcup-2026";

describe("Portaldot market service", () => {
  afterEach(async () => {
    vi.unstubAllGlobals();
    await clearCache();
  });

  it("loads the matching Portaldot registry item and emits three outcome candidates", async () => {
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/markets.json")) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                network: "portaldot-mainnet",
                matchId: "wc-2026-001-mex-rsa",
                marketId: 1,
                officialMatchNumber: 1,
                teamA: "Mexico",
                teamB: "South Africa",
                group: "Group A",
                stage: "Matchday 1",
                kickoffUtc: "2026-06-11T19:00:00.000Z",
                closeTimeUtc: "2026-06-11T18:55:00.000Z",
                regularTimeOnly: true,
                settlementSource: "FIFA official result",
                contractAddress: "5FakePortaldotContract",
                referenceProbabilities: { teamA: 0.66, draw: 0.22, teamB: 0.12 },
                referenceOddsBps: { teamA: 15152, draw: 45455, teamB: 83333 }
              }
            ]),
            { status: 200 }
          )
        );
      }
      if (url.includes("/champion-odds.json") || url.includes("/portaldot-champion.json")) {
        return Promise.resolve(new Response(JSON.stringify({ entries: [] }), { status: 200 }));
      }

      throw new Error(`Unexpected fetch ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const markets = await searchPortaldotMarketsForMatch(worldCupMatches2026[0]);

    expect(markets.map((market) => market.outcomeIntent)).toEqual(["teamA", "draw", "teamB"]);
    expect(markets[0]).toMatchObject({
      id: "portaldot:1:teamA",
      title: "Mexico wins in regular time",
      eventTitle: "Mexico vs South Africa",
      provider: "Portaldot",
      marketId: "1",
      contractAddress: "5FakePortaldotContract",
      oddsSource: "reference",
      yesPrice: 0.66,
      referenceProbability: 0.66,
      payoutMultiple: 1.5152,
      acceptingOrders: true,
      officialUrl: "http://portaldot.maxfugui.top/?matchId=wc-2026-001-mex-rsa&outcome=teamA&source=world-cup-copilot"
    });
    expect(markets[1]).toMatchObject({
      title: "Draw in regular time",
      payoutMultiple: 4.5455
    });
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining("polymarket"), expect.anything());
  });

  it("returns planned reference candidates before contract deployment", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/markets.json")) {
          return Promise.resolve(
            new Response(
              JSON.stringify([
                {
                  network: "portaldot-mainnet",
                  matchId: "wc-2026-001-mex-rsa",
                  marketId: 1,
                  teamA: "Mexico",
                  teamB: "South Africa",
                  referenceProbabilities: { teamA: 0.66, draw: 0.22, teamB: 0.12 },
                  referenceOddsBps: { teamA: 15152, draw: 45455, teamB: 83333 }
                }
              ]),
              { status: 200 }
            )
          );
        }
        if (url.includes("/champion-odds.json") || url.includes("/portaldot-champion.json")) {
          return Promise.resolve(new Response(JSON.stringify({ entries: [] }), { status: 200 }));
        }
        return Promise.reject(new Error(`Unexpected fetch ${url}`));
      })
    );

    const markets = await searchPortaldotMarketsForMatch(worldCupMatches2026[0]);

    expect(markets).toHaveLength(3);
    expect(markets[0]).toMatchObject({
      marketId: "1",
      oddsSource: "reference",
      acceptingOrders: false,
      enableOrderBook: false
    });
  });

  it("adds champion reference candidates for tournament analysis", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/markets.json")) {
          return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
        }
        if (url.includes("/champion-odds.json") || url.includes("/portaldot-champion.json")) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                entries: [
                  { team: "Spain", probability: 0.17, oddsBps: 58824 },
                  { team: "Mexico", probability: 0.08, oddsBps: 125000 }
                ]
              }),
              { status: 200 }
            )
          );
        }
        return Promise.reject(new Error(`Unexpected fetch ${url}`));
      })
    );

    const markets = await searchPortaldotMarketsForMatch(worldCupMatches2026[0]);

    expect(markets.some((market) => market.title === "Spain wins 2026 World Cup")).toBe(true);
    expect(markets.find((market) => market.title === "Mexico wins 2026 World Cup")).toMatchObject({
      oddsSource: "reference",
      acceptingOrders: false,
      payoutMultiple: 12.5
    });
  });

  it("builds a dapp fallback URL from the detected fixture", () => {
    expect(buildPortaldotDappUrl(worldCupMatches2026[0])).toBe(
      "http://portaldot.maxfugui.top/?matchId=2026-group-a-mexico-south-africa&source=world-cup-copilot"
    );
  });
});
