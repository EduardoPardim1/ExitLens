import { describe, expect, it } from "vitest";
import {
  buildPortfolioExitReport,
  calculateSingleAssetExit,
  MARKET_SCENARIOS,
  resolveEffectiveDepthUsd,
} from "./exit-model";
import { SIMULATED_PORTFOLIOS } from "@/lib/demo/portfolios";
import { NATIVE_SOL_MINT } from "@/lib/solana/tokens";

describe("ExitLens liquidity & exit-value model", () => {
  it("never treats total pool reserve TVL as guaranteed 1:1 exit depth", () => {
    const depth = resolveEffectiveDepthUsd({
      poolReserveUsd: 200_000,
      volume24hUsd: 50_000,
      isStablecoin: false,
      scenario: MARKET_SCENARIOS.normal,
    });

    // Only 50% quote-side capacity of the $200k pool = $100k effective depth in normal conditions
    expect(depth.usedSource).toBe("reserve");
    expect(depth.effectiveDepthUsd).toBe(100_000);
  });

  it("never pays out more than modeled depth for oversized positions", () => {
    const result = calculateSingleAssetExit({
      nominalUsd: 1e12, effectiveDepthUsd: 10, isStablecoin: false,
      scenario: MARKET_SCENARIOS.normal,
    });
    expect(result.estimatedExitUsd).toBeLessThanOrEqual(10);
    expect(result.estimatedExitUsd).toBeCloseTo(10);
  });

  it("computes hypothetical constant-product slippage lower than nominal value", () => {
    const exit = calculateSingleAssetExit({
      nominalUsd: 100_000,
      effectiveDepthUsd: 100_000,
      isStablecoin: false,
      scenario: MARKET_SCENARIOS.normal,
    });

    expect(exit.estimatedSlippagePct).toBeCloseTo(0.5, 4);
    expect(exit.estimatedExitUsd).toBeCloseTo(50_000, 2);
    expect(exit.haircutUsd).toBeCloseTo(50_000, 2);
    expect(exit.recoveryRatio).toBeCloseTo(0.5, 4);
  });

  it("degrades recoverable exit value monotonically across Normal -> Stressed -> Crisis", () => {
    const preset = SIMULATED_PORTFOLIOS["long-tail-treasury"];
    const normal = buildPortfolioExitReport({
      address: preset.address,
      isSimulated: true,
      simulationLabel: preset.label,
      scenarioId: "normal",
      fetchedAt: "2026-12-03T18:00:00.000Z",
      rpcHost: "simulated",
      slot: null,
      coingeckoTier: "simulated",
      coingeckoKeyConfigured: false,
      rawHoldings: preset.holdings,
      marketData: preset.marketData,
    });

    expect(normal.exitGrade).toBeNull();
    expect(normal.scenarioComparison[0].nominalUsd).toBe(normal.totalNominalUsd);
    expect(normal.holdings.find(h=>h.symbol==="USDC")?.estimatedSlippagePct).toBe(0);
    expect(normal.isSimulated).toBe(true);
    expect(normal.unpricedTokenCount).toBe(1);
    expect(normal.pricedTokenCount).toBe(5);
    expect(normal.totalEstimatedExitUsd).toBeLessThan(normal.totalNominalUsd!);

    const [sNormal, sStressed, sCrisis] = normal.scenarioComparison;
    expect(sNormal.estimatedExitUsd).toBeGreaterThan(sStressed.estimatedExitUsd!);
    expect(sStressed.estimatedExitUsd).toBeGreaterThan(sCrisis.estimatedExitUsd!);
  });

  it("keeps unpriced tokens explicitly separated as null instead of inventing values", () => {
    const report = buildPortfolioExitReport({
      address: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
      isSimulated: false,
      scenarioId: "normal",
      fetchedAt: "2026-12-03T18:00:00.000Z",
      rpcHost: "api.mainnet-beta.solana.com",
      slot: 123456,
      coingeckoTier: "public-keyless",
      coingeckoKeyConfigured: false,
      rawHoldings: [
        {
          mint: NATIVE_SOL_MINT,
          program: "native",
          symbol: "SOL",
          name: "Solana",
          amount: 10,
          decimals: 9,
          tokenAccountCount: 1,
        },
        {
          mint: "UnknownMint111111111111111111111111111111111",
          program: "spl-token",
          symbol: "Unkn...111",
          name: "Unverified SPL Token",
          amount: 5000,
          decimals: 6,
          tokenAccountCount: 1,
        },
      ],
      marketData: {
        [NATIVE_SOL_MINT]: {
          mint: NATIVE_SOL_MINT,
          symbol: "SOL",
          name: "Solana",
          priceUsd: 100,
          volume24hUsd: 2_000_000_000,
          marketCapUsd: 45_000_000_000,
          priceChange24hPct: 0,
          poolReserveUsd: null,
          liquiditySource: "none",
          sourceEndpoint: "/api/v3/simple/price",
        },
      },
    });

    expect(report.totalNominalUsd).toBeCloseTo(1000, 2);
    expect(report.pricedTokenCount).toBe(1);
    expect(report.unpricedTokenCount).toBe(1);
    expect(report.holdings[0].estimatedExitUsd).toBeNull();
    expect(report.totalEstimatedExitUsd).toBeNull();
    expect(report.exitGrade).toBeNull();
    const unpriced = report.holdings.find((h) => h.riskTier === "unpriced");
    expect(unpriced?.nominalUsd).toBeNull();
    expect(unpriced?.estimatedExitUsd).toBeNull();
  });
});

it("keeps nearly complete coverage visibly partial", async () => {
  const {formatCoverage} = await import("@/lib/utils");
  expect(formatCoverage(99.99999,100)).toBe("<100%");
  expect(formatCoverage(100,100)).toBe("100.000%");
});
