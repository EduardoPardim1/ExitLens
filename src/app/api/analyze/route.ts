import {guarded} from "@/lib/guard";
import {AccountTypeError} from "@/lib/solana/rpc";
import { USDC, budget } from "@/lib/quote";
import { NextRequest, NextResponse } from "next/server";
import {
  buildPortfolioExitReport,
  MARKET_SCENARIOS,
  type MarketScenarioId,
} from "@/lib/analytics/exit-model";
import { fetchCoinGeckoSolanaMarketData } from "@/lib/coingecko/client";
import { SIMULATED_PORTFOLIOS } from "@/lib/demo/portfolios";
import { fetchSolanaWalletSnapshot } from "@/lib/solana/rpc";
import { validateSolanaAddress } from "@/lib/solana/validation";

function parseScenario(raw: string | null): MarketScenarioId {
  if (raw && Object.hasOwn(MARKET_SCENARIOS,raw)) {
    return raw as MarketScenarioId;
  }
  return "normal";
}

const allow = budget(8);
async function handle(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const demoId = searchParams.get("demo")?.trim();
  const address = searchParams.get("address")?.trim() || "";
  const scenarioId = parseScenario(searchParams.get("scenario"));

  // 1. Handle explicitly labeled SIMULATED demo presets
  if (demoId) {
    const preset = Object.hasOwn(SIMULATED_PORTFOLIOS,demoId) ? SIMULATED_PORTFOLIOS[demoId] : null;
    if (!preset) {
      return NextResponse.json(
        { error: "Unknown simulated preset" },
        { status: 400 }
      );
    }

    const report = buildPortfolioExitReport({
      address: preset.address,
      isSimulated: true,
      simulationLabel: `${preset.label} (${preset.badge})`,
      scenarioId,
      fetchedAt: new Date().toISOString(),
      rpcHost: "simulated-local-dataset",
      slot: null,
      coingeckoTier: "simulated",
      coingeckoKeyConfigured: false,
      rawHoldings: preset.holdings,
      marketData: preset.marketData,
      warnings: [
        "SIMULATED PORTFOLIO: Token balances, prices, and pool reserves in this preset are synthetic demonstration values for judge walkthroughs — not live wallet data.",
      ],
    });

    return NextResponse.json(report);
  }

  // 2. Validate public Solana wallet address
  const validation = validateSolanaAddress(address);
  if (!validation.valid) {
    return NextResponse.json(
      {
        error: validation.error,
        securityWarning: validation.securityWarning,
      },
      { status: 400 }
    );
  }

  // 3. Query live Solana RPC + CoinGecko market/liquidity data
  if (!allow()) return NextResponse.json({error:"Analysis limit reached. Retry in one minute."},{status:429});
  try {
    const walletSnapshot = await fetchSolanaWalletSnapshot(validation.normalized);

    if (walletSnapshot.holdings.length === 0) {
      const emptyReport = buildPortfolioExitReport({
        address: walletSnapshot.address,
        isSimulated: false,
        scenarioId,
        fetchedAt: walletSnapshot.fetchedAt,
        rpcHost: walletSnapshot.rpcHost,
        slot: walletSnapshot.slot,
        coingeckoTier: "public-keyless",
        coingeckoKeyConfigured: Boolean(process.env.COINGECKO_API_KEY?.trim()),
        rawHoldings: [],
        marketData: {},
        warnings: [
          ...walletSnapshot.warnings,
          "No active SOL or SPL/Token-2022 balances were found on-chain for this public address.",
        ],
      });
      return NextResponse.json(emptyReport);
    }

    const mints = walletSnapshot.holdings.map((h) => h.mint);
    const marketBatch = await fetchCoinGeckoSolanaMarketData([USDC,...mints]);

    const report = buildPortfolioExitReport({
      address: walletSnapshot.address,
      isSimulated: false,
      scenarioId,
      fetchedAt: marketBatch.fetchedAt,
      rpcHost: walletSnapshot.rpcHost,
      slot: walletSnapshot.slot,
      coingeckoTier: marketBatch.tier,
      coingeckoKeyConfigured: marketBatch.keyConfigured,
      rawHoldings: walletSnapshot.holdings,
      marketData: marketBatch.tokens,
      warnings: [...walletSnapshot.warnings, ...marketBatch.warnings],
    });

    return NextResponse.json(report);
  } catch (error) {
    const message =
      error instanceof AccountTypeError ? error.message : "Failed to inspect Solana wallet.";
    return NextResponse.json({ error: message }, { status: error instanceof AccountTypeError ? 422 : 502 });
  }
}
const live = guarded(handle);
export function GET(request:NextRequest) {
  return request.nextUrl.searchParams.get("demo")?.trim() ? handle(request) : live(request);
}
