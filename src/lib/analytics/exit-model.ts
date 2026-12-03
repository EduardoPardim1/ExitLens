import type { CoinGeckoAuthTier, CoinGeckoTokenMarketData } from "@/lib/coingecko/client";
import type { RawTokenHolding } from "@/lib/solana/rpc";
import { getKnownTokenMetadata } from "@/lib/solana/tokens";

export type MarketScenarioId = "normal" | "stressed" | "crisis";

export interface MarketScenarioConfig {
  id: MarketScenarioId;
  label: string;
  shortLabel: string;
  description: string;
  /** Fraction of normal effective quote-side depth remaining */
  liquidityDepthFactor: number;
  /** Macro beta / panic spread haircut applied on top of slippage */
  marketShockHaircut: number;
}

export const MARKET_SCENARIOS: Record<MarketScenarioId, MarketScenarioConfig> = {
  normal: {
    id: "normal",
    label: "Normal Market",
    shortLabel: "Normal",
    description: "Current observed DEX depth with standard AMM price impact and zero panic shock.",
    liquidityDepthFactor: 1.0,
    marketShockHaircut: 0.0,
  },
  stressed: {
    id: "stressed",
    label: "Stressed Liquidity (-45% Depth)",
    shortLabel: "Stressed",
    description: "Models 45% LP withdrawal during market volatility plus a 5% adverse spread haircut.",
    liquidityDepthFactor: 0.55,
    marketShockHaircut: 0.05,
  },
  crisis: {
    id: "crisis",
    label: "Crisis / Thin-Book (-75% Depth)",
    shortLabel: "Crisis",
    description: "Models severe LP flight (-75% depth) and 15% correlated sell-off pressure.",
    liquidityDepthFactor: 0.25,
    marketShockHaircut: 0.15,
  },
};

export interface HoldingExitAnalysis {
  mint: string;
  symbol: string;
  name: string;
  program: "native" | "spl-token" | "token-2022";
  amount: number;
  priceUsd: number | null;
  nominalUsd: number | null;
  poolReserveUsd: number | null;
  volume24hUsd: number | null;
  topPoolName?: string | null;
  topPoolDex?: string | null;
  liquiditySource: "geckoterminal-reserve" | "coingecko-volume-proxy" | "none";
  effectiveDepthUsd: number | null;
  estimatedSlippagePct: number | null;
  estimatedExitUsd: number | null;
  haircutUsd: number | null;
  recoveryRatio: number | null;
  portfolioWeightPct: number | null;
  riskTier: "liquid" | "moderate" | "illiquid" | "unpriced";
  isStablecoin: boolean;
}

export interface PortfolioExitReport {
  address: string;
  isSimulated: boolean;
  simulationLabel?: string;
  scenario: MarketScenarioConfig;
  fetchedAt: string;
  rpcHost: string;
  slot: number | null;
  coingeckoTier: CoinGeckoAuthTier | "simulated";
  coingeckoKeyConfigured: boolean;
  pricedTokenCount: number;
  unpricedTokenCount: number;
  totalNominalUsd: number;
  totalEstimatedExitUsd: number;
  totalHaircutUsd: number;
  overallRecoveryRatio: number;
  /** Herfindahl-Hirschman Index normalized 0..100 */
  concentrationScore: number;
  top1SharePct: number;
  top3SharePct: number;
  illiquidExposurePct: number;
  exitGrade: "A" | "B" | "C" | "D" | "F";
  riskLevel: "Low" | "Moderate" | "Elevated" | "Severe";
  holdings: HoldingExitAnalysis[];
  warnings: string[];
  scenarioComparison: Array<{
    id: MarketScenarioId;
    label: string;
    nominalUsd: number;
    estimatedExitUsd: number;
    haircutUsd: number;
    recoveryRatio: number;
  }>;
}

/**
 * Estimates the quote-side depth available for an immediate liquidation.
 * Total pool reserve is NEVER treated as guaranteed exit value:
 * in a 50/50 pool only ~50% is quote-side capacity, and even less during stress.
 * If only 24h volume is available, a conservative 10% daily volume depth proxy is used (8% for stablecoins gets 35%).
 */
export function resolveEffectiveDepthUsd(params: {
  poolReserveUsd: number | null;
  volume24hUsd: number | null;
  isStablecoin: boolean;
  scenario: MarketScenarioConfig;
}): { effectiveDepthUsd: number | null; usedSource: "reserve" | "volume-proxy" | "none" } {
  const { poolReserveUsd, volume24hUsd, isStablecoin, scenario } = params;

  if (poolReserveUsd !== null && poolReserveUsd > 0) {
    const baseQuoteDepth = poolReserveUsd * 0.5;
    return {
      effectiveDepthUsd: baseQuoteDepth * scenario.liquidityDepthFactor,
      usedSource: "reserve",
    };
  }

  if (volume24hUsd !== null && volume24hUsd > 0) {
    // Conservative proxy: 12% of 24h volume as immediate orderbook/AMM depth (higher for deep stables)
    const proxyFactor = isStablecoin ? 0.35 : 0.12;
    const baseQuoteDepth = volume24hUsd * proxyFactor;
    return {
      effectiveDepthUsd: baseQuoteDepth * scenario.liquidityDepthFactor,
      usedSource: "volume-proxy",
    };
  }

  return { effectiveDepthUsd: null, usedSource: "none" };
}

/**
 * Computes conservative AMM constant-product slippage + scenario shock for a single position.
 */
export function calculateSingleAssetExit(params: {
  nominalUsd: number;
  effectiveDepthUsd: number | null;
  isStablecoin: boolean;
  scenario: MarketScenarioConfig;
}): {
  estimatedSlippagePct: number;
  estimatedExitUsd: number;
  haircutUsd: number;
  recoveryRatio: number;
} {
  const { nominalUsd, effectiveDepthUsd, isStablecoin, scenario } = params;

  if (nominalUsd <= 0) {
    return {
      estimatedSlippagePct: 0,
      estimatedExitUsd: 0,
      haircutUsd: 0,
      recoveryRatio: 1,
    };
  }

  if (effectiveDepthUsd === null || effectiveDepthUsd <= 0) {
    // Priced token with zero observed liquidity depth -> assume severe 85-95% haircut
    const fallbackSlippage = 0.85;
    const shock = isStablecoin ? scenario.marketShockHaircut * 0.15 : scenario.marketShockHaircut;
    const recoveryRatio = Math.max(0.02, (1 - fallbackSlippage) * (1 - shock));
    const estimatedExitUsd = nominalUsd * recoveryRatio;
    return {
      estimatedSlippagePct: fallbackSlippage,
      estimatedExitUsd,
      haircutUsd: nominalUsd - estimatedExitUsd,
      recoveryRatio,
    };
  }

  // Constant-product impact: impact = position / (effectiveDepth + position)
  const rawSlippage = nominalUsd / (effectiveDepthUsd + nominalUsd);
  const estimatedSlippagePct = Math.min(0.98, Math.max(0, rawSlippage));

  // Stablecoins absorb only a fraction of correlated beta shock (de-peg tail risk)
  const effectiveShock = isStablecoin
    ? scenario.marketShockHaircut * 0.1
    : scenario.marketShockHaircut;

  const recoveryRatio = Math.max(0.01, (1 - estimatedSlippagePct) * (1 - effectiveShock));
  const estimatedExitUsd = nominalUsd * recoveryRatio;
  const haircutUsd = Math.max(0, nominalUsd - estimatedExitUsd);

  return {
    estimatedSlippagePct,
    estimatedExitUsd,
    haircutUsd,
    recoveryRatio,
  };
}

export function classifyRiskTier(params: {
  nominalUsd: number | null;
  recoveryRatio: number | null;
}): "liquid" | "moderate" | "illiquid" | "unpriced" {
  const { nominalUsd, recoveryRatio } = params;
  if (nominalUsd === null || recoveryRatio === null) return "unpriced";
  if (recoveryRatio >= 0.9) return "liquid";
  if (recoveryRatio >= 0.65) return "moderate";
  return "illiquid";
}

export function computeExitGrade(
  overallRecoveryRatio: number,
  illiquidExposurePct: number,
  concentrationScore: number
): { exitGrade: "A" | "B" | "C" | "D" | "F"; riskLevel: "Low" | "Moderate" | "Elevated" | "Severe" } {
  const compositePenalty =
    (1 - overallRecoveryRatio) * 65 +
    illiquidExposurePct * 0.25 +
    Math.max(0, concentrationScore - 35) * 0.2;

  if (compositePenalty <= 8) return { exitGrade: "A", riskLevel: "Low" };
  if (compositePenalty <= 18) return { exitGrade: "B", riskLevel: "Moderate" };
  if (compositePenalty <= 32) return { exitGrade: "C", riskLevel: "Elevated" };
  if (compositePenalty <= 50) return { exitGrade: "D", riskLevel: "Severe" };
  return { exitGrade: "F", riskLevel: "Severe" };
}

export function buildPortfolioExitReport(params: {
  address: string;
  isSimulated: boolean;
  simulationLabel?: string;
  scenarioId: MarketScenarioId;
  fetchedAt: string;
  rpcHost: string;
  slot: number | null;
  coingeckoTier: CoinGeckoAuthTier | "simulated";
  coingeckoKeyConfigured: boolean;
  rawHoldings: RawTokenHolding[];
  marketData: Record<string, CoinGeckoTokenMarketData>;
  warnings?: string[];
}): PortfolioExitReport {
  const scenario = MARKET_SCENARIOS[params.scenarioId];

  const computeForScenario = (sc: MarketScenarioConfig) => {
    let totalNominalUsd = 0;
    let totalEstimatedExitUsd = 0;
    let pricedTokenCount = 0;
    let unpricedTokenCount = 0;

    const preliminary: HoldingExitAnalysis[] = params.rawHoldings.map((holding) => {
      const market = params.marketData[holding.mint];
      const known = getKnownTokenMetadata(holding.mint);
      const isStablecoin = Boolean(known?.isStablecoin);
      const symbol = market?.symbol || holding.symbol;
      const name = market?.name || holding.name;
      const priceUsd = market?.priceUsd ?? null;

      if (priceUsd === null || priceUsd <= 0) {
        unpricedTokenCount += 1;
        return {
          mint: holding.mint,
          symbol,
          name,
          program: holding.program,
          amount: holding.amount,
          priceUsd: null,
          nominalUsd: null,
          poolReserveUsd: market?.poolReserveUsd ?? null,
          volume24hUsd: market?.volume24hUsd ?? null,
          topPoolName: market?.topPoolName ?? null,
          topPoolDex: market?.topPoolDex ?? null,
          liquiditySource: market?.liquiditySource ?? "none",
          effectiveDepthUsd: null,
          estimatedSlippagePct: null,
          estimatedExitUsd: null,
          haircutUsd: null,
          recoveryRatio: null,
          portfolioWeightPct: null,
          riskTier: "unpriced",
          isStablecoin,
        };
      }

      pricedTokenCount += 1;
      const nominalUsd = holding.amount * priceUsd;
      const { effectiveDepthUsd } = resolveEffectiveDepthUsd({
        poolReserveUsd: market?.poolReserveUsd ?? null,
        volume24hUsd: market?.volume24hUsd ?? null,
        isStablecoin,
        scenario: sc,
      });

      const exitCalc = calculateSingleAssetExit({
        nominalUsd,
        effectiveDepthUsd,
        isStablecoin,
        scenario: sc,
      });

      totalNominalUsd += nominalUsd;
      totalEstimatedExitUsd += exitCalc.estimatedExitUsd;

      return {
        mint: holding.mint,
        symbol,
        name,
        program: holding.program,
        amount: holding.amount,
        priceUsd,
        nominalUsd,
        poolReserveUsd: market?.poolReserveUsd ?? null,
        volume24hUsd: market?.volume24hUsd ?? null,
        topPoolName: market?.topPoolName ?? null,
        topPoolDex: market?.topPoolDex ?? null,
        liquiditySource: market?.liquiditySource ?? "none",
        effectiveDepthUsd,
        estimatedSlippagePct: exitCalc.estimatedSlippagePct,
        estimatedExitUsd: exitCalc.estimatedExitUsd,
        haircutUsd: exitCalc.haircutUsd,
        recoveryRatio: exitCalc.recoveryRatio,
        portfolioWeightPct: null,
        riskTier: classifyRiskTier({ nominalUsd, recoveryRatio: exitCalc.recoveryRatio }),
        isStablecoin,
      };
    });

    // Sort by nominal USD descending (unpriced at bottom sorted by token amount)
    preliminary.sort((a, b) => {
      if (a.nominalUsd !== null && b.nominalUsd !== null) return b.nominalUsd - a.nominalUsd;
      if (a.nominalUsd !== null) return -1;
      if (b.nominalUsd !== null) return 1;
      return b.amount - a.amount;
    });

    let hhi = 0;
    let illiquidNominalUsd = 0;

    for (const h of preliminary) {
      if (h.nominalUsd !== null && totalNominalUsd > 0) {
        const weight = h.nominalUsd / totalNominalUsd;
        h.portfolioWeightPct = weight * 100;
        hhi += weight * weight * 100;
        if (h.riskTier === "illiquid" || h.riskTier === "moderate") {
          illiquidNominalUsd += h.nominalUsd;
        }
      }
    }

    const pricedWeights = preliminary
      .filter((h) => h.portfolioWeightPct !== null)
      .map((h) => h.portfolioWeightPct as number);

    const top1SharePct = pricedWeights[0] ?? 0;
    const top3SharePct = pricedWeights.slice(0, 3).reduce((acc, w) => acc + w, 0);
    const illiquidExposurePct =
      totalNominalUsd > 0 ? (illiquidNominalUsd / totalNominalUsd) * 100 : 0;
    const totalHaircutUsd = Math.max(0, totalNominalUsd - totalEstimatedExitUsd);
    const overallRecoveryRatio =
      totalNominalUsd > 0 ? totalEstimatedExitUsd / totalNominalUsd : 1;

    return {
      holdings: preliminary,
      pricedTokenCount,
      unpricedTokenCount,
      totalNominalUsd,
      totalEstimatedExitUsd,
      totalHaircutUsd,
      overallRecoveryRatio,
      concentrationScore: Math.min(100, Math.round(hhi)),
      top1SharePct,
      top3SharePct,
      illiquidExposurePct,
    };
  };

  const primary = computeForScenario(scenario);
  const { exitGrade, riskLevel } = computeExitGrade(
    primary.overallRecoveryRatio,
    primary.illiquidExposurePct,
    primary.concentrationScore
  );

  const scenarioComparison = (["normal", "stressed", "crisis"] as MarketScenarioId[]).map(
    (id) => {
      const sc = MARKET_SCENARIOS[id];
      const computed = computeForScenario(sc);
      return {
        id,
        label: sc.shortLabel,
        nominalUsd: computed.totalNominalUsd,
        estimatedExitUsd: computed.totalEstimatedExitUsd,
        haircutUsd: computed.totalHaircutUsd,
        recoveryRatio: computed.overallRecoveryRatio,
      };
    }
  );

  return {
    address: params.address,
    isSimulated: params.isSimulated,
    simulationLabel: params.simulationLabel,
    scenario,
    fetchedAt: params.fetchedAt,
    rpcHost: params.rpcHost,
    slot: params.slot,
    coingeckoTier: params.coingeckoTier,
    coingeckoKeyConfigured: params.coingeckoKeyConfigured,
    pricedTokenCount: primary.pricedTokenCount,
    unpricedTokenCount: primary.unpricedTokenCount,
    totalNominalUsd: primary.totalNominalUsd,
    totalEstimatedExitUsd: primary.totalEstimatedExitUsd,
    totalHaircutUsd: primary.totalHaircutUsd,
    overallRecoveryRatio: primary.overallRecoveryRatio,
    concentrationScore: primary.concentrationScore,
    top1SharePct: primary.top1SharePct,
    top3SharePct: primary.top3SharePct,
    illiquidExposurePct: primary.illiquidExposurePct,
    exitGrade,
    riskLevel,
    holdings: primary.holdings,
    warnings: params.warnings ?? [],
    scenarioComparison,
  };
}
