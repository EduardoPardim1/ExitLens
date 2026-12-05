import { USDC } from "@/lib/quote";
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
    description: "Hypothetical balanced pool with standard AMM price impact and zero panic shock.",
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
  decimals: number;
  rawAmount?: string;
  priceUsd: number | null;
  nominalUsd: number | null;
  poolReserveUsd: number | null;
  volume24hUsd: number | null;
  topPoolName?: string | null;
  topPoolDex?: string | null;
  liquiditySource: "geckoterminal-reserve" | "none";
  effectiveDepthUsd: number | null;
  estimatedSlippagePct: number | null;
  estimatedExitUsd: number | null;
  haircutUsd: number | null;
  recoveryRatio: number | null;
  portfolioWeightPct: number | null;
  riskTier: "liquid" | "moderate" | "illiquid" | "unpriced" | "unknown";
  isStablecoin: boolean;
}

export interface PortfolioExitReport {
  usdcPrice: number | null;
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
  totalNominalUsd: number | null;
  totalEstimatedExitUsd: number | null;
  totalHaircutUsd: number | null;
  overallRecoveryRatio: number | null;
  /** Herfindahl-Hirschman Index normalized 0..100 */
  concentrationScore: number | null;
  top1SharePct: number | null;
  top3SharePct: number | null;
  illiquidExposurePct: number | null;
  exitGrade: "A" | "B" | "C" | "D" | "F" | null;
  riskLevel: "Low" | "Moderate" | "Elevated" | "Severe" | null;
  holdings: HoldingExitAnalysis[];
  warnings: string[];
  scenarioComparison: Array<{
    id: MarketScenarioId;
    label: string;
    nominalUsd: number | null;
    estimatedExitUsd: number | null;
    haircutUsd: number | null;
    recoveryRatio: number | null;
  }>;
}

/**
 * Hypothetical balanced constant-product pool using the top pool alone.
 */
export function resolveEffectiveDepthUsd(params: {
  poolReserveUsd: number | null;
  volume24hUsd: number | null;
  isStablecoin: boolean;
  scenario: MarketScenarioConfig;
}): { effectiveDepthUsd: number | null; usedSource: "reserve" | "none" } {
  const { poolReserveUsd, scenario } = params;

  if (poolReserveUsd !== null && poolReserveUsd > 0) {
    const baseQuoteDepth = poolReserveUsd * 0.5;
    return {
      effectiveDepthUsd: baseQuoteDepth * scenario.liquidityDepthFactor,
      usedSource: "reserve",
    };
  }

  return { effectiveDepthUsd: null, usedSource: "none" };
}

/**
 * Computes hypothetical AMM constant-product slippage + scenario shock for a single position.
 */
export function calculateSingleAssetExit(params: {
  nominalUsd: number;
  effectiveDepthUsd: number | null;
  isStablecoin: boolean;
  scenario: MarketScenarioConfig;
}): {
  estimatedSlippagePct: number | null;
  estimatedExitUsd: number | null;
  haircutUsd: number | null;
  recoveryRatio: number | null;
} {
  const { nominalUsd, effectiveDepthUsd, isStablecoin, scenario } = params;

  if (effectiveDepthUsd === null || effectiveDepthUsd <= 0 || nominalUsd <= 0) {
    return { estimatedSlippagePct: null, estimatedExitUsd: null, haircutUsd: null, recoveryRatio: null };
  }

  const estimatedSlippagePct = nominalUsd / (effectiveDepthUsd + nominalUsd);

  // Stablecoins absorb only a fraction of correlated beta shock (de-peg tail risk)
  const effectiveShock = isStablecoin
    ? scenario.marketShockHaircut * 0.1
    : scenario.marketShockHaircut;

  const recoveryRatio = (effectiveDepthUsd / (effectiveDepthUsd + nominalUsd)) * (1 - effectiveShock);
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
}): "liquid" | "moderate" | "illiquid" | "unpriced" | "unknown" {
  const { nominalUsd, recoveryRatio } = params;
  if (nominalUsd === null) return "unpriced";
  if (recoveryRatio === null) return "unknown";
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
          amount: holding.amount, decimals: holding.decimals, rawAmount: holding.rawAmount,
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

      const depeg = sc.marketShockHaircut * 0.1;
      const exitCalc = holding.mint === USDC ? {
        estimatedSlippagePct: 0, recoveryRatio: 1-depeg,
        estimatedExitUsd: nominalUsd*(1-depeg), haircutUsd: nominalUsd*depeg,
      } : calculateSingleAssetExit({
        nominalUsd,
        effectiveDepthUsd,
        isStablecoin,
        scenario: sc,
      });

      totalNominalUsd += nominalUsd;
      totalEstimatedExitUsd += exitCalc.estimatedExitUsd ?? 0;

      return {
        mint: holding.mint,
        symbol,
        name,
        program: holding.program,
        amount: holding.amount, decimals: holding.decimals, rawAmount: holding.rawAmount,
        priceUsd,
        nominalUsd,
        poolReserveUsd: market?.poolReserveUsd ?? null,
        volume24hUsd: market?.volume24hUsd ?? null,
        topPoolName: market?.topPoolName ?? null,
        topPoolDex: market?.topPoolDex ?? null,
        liquiditySource: market?.liquiditySource ?? "none",
        effectiveDepthUsd: holding.mint === USDC ? null : effectiveDepthUsd,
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

    const covered = totalNominalUsd > 0 && preliminary.every(h => h.riskTier !== "unknown");
    return {
      holdings: preliminary,
      pricedTokenCount,
      unpricedTokenCount,
      totalNominalUsd,
      totalEstimatedExitUsd: covered ? totalEstimatedExitUsd : null,
      totalHaircutUsd: covered ? totalHaircutUsd : null,
      overallRecoveryRatio: covered ? overallRecoveryRatio : null,
      concentrationScore: Math.min(100, Math.round(hhi)),
      top1SharePct,
      top3SharePct,
      illiquidExposurePct: covered ? illiquidExposurePct : null,
    };
  };

  const primary = computeForScenario(scenario);
  const { exitGrade, riskLevel } = primary.unpricedTokenCount > 0 || (!params.isSimulated && !!params.warnings?.length) || primary.overallRecoveryRatio === null || primary.illiquidExposurePct === null
    ? { exitGrade: null, riskLevel: null }
    : computeExitGrade(
    primary.overallRecoveryRatio,
    primary.illiquidExposurePct,
    primary.concentrationScore
  );

  const scenarioComparison = (["normal", "stressed", "crisis"] as MarketScenarioId[]).map(
    (id) => {
      const sc = MARKET_SCENARIOS[id];
      const subset = computeForScenario(sc).holdings.filter(h=>h.estimatedExitUsd!==null);
      const basis = subset.reduce((n,h)=>n+h.nominalUsd!,0);
      const exit = subset.reduce((n,h)=>n+h.estimatedExitUsd!,0);
      return {
        id,
        label: sc.shortLabel,
        nominalUsd: basis || null,
        estimatedExitUsd: basis ? exit : null,
        haircutUsd: basis ? basis-exit : null,
        recoveryRatio: basis ? exit/basis : null,
      };
    }
  );

  return {
    address: params.address,
    usdcPrice: params.marketData[USDC]?.priceUsd || null,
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
    totalNominalUsd: primary.pricedTokenCount ? primary.totalNominalUsd : null,
    totalEstimatedExitUsd: primary.totalEstimatedExitUsd,
    totalHaircutUsd: primary.totalHaircutUsd,
    overallRecoveryRatio: primary.overallRecoveryRatio,
    concentrationScore: primary.pricedTokenCount ? primary.concentrationScore : null,
    top1SharePct: primary.pricedTokenCount ? primary.top1SharePct : null,
    top3SharePct: primary.pricedTokenCount ? primary.top3SharePct : null,
    illiquidExposurePct: primary.illiquidExposurePct,
    exitGrade,
    riskLevel,
    holdings: primary.holdings,
    warnings: [
      ...(params.warnings ?? []),
      "USDC needs no swap or depth. Its stress loss is hypothetical USD depreciation only. Other assets assume a 50/50 pool. Live pairs require wrapped SOL, USDC or USDT as counterasset. Active ranges, fees and shared routes are unknown. Execution may be better, worse or impossible.",
      ...(primary.unpricedTokenCount ? ["Subtotals exclude unpriced holdings. Overall risk is unknown."] : []),
      ...(primary.overallRecoveryRatio === null ? ["Exit totals and grade unavailable. A price and positive pool reserve are required for each converted position."] : []),
    ],
    scenarioComparison,
  };
}
