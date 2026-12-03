import type { CoinGeckoTokenMarketData } from "@/lib/coingecko/client";
import type { RawTokenHolding } from "@/lib/solana/rpc";
import { NATIVE_SOL_MINT } from "@/lib/solana/tokens";

export interface SimulatedPortfolioPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  address: string;
  holdings: RawTokenHolding[];
  marketData: Record<string, CoinGeckoTokenMarketData>;
}

export interface LiveWalletPreset {
  id: string;
  label: string;
  address: string;
  note: string;
}

export const LIVE_WALLET_PRESETS: LiveWalletPreset[] = [
  {
    id: "ecosystem-sample",
    label: "Live Public Wallet #1",
    address: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    note: "Verified 32-byte Solana public address queried live via Solana JSON-RPC & CoinGecko.",
  },
  {
    id: "sol-labs-sample",
    label: "Live Public Wallet #2",
    address: "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg",
    note: "Verified 32-byte Solana public address queried live via Solana JSON-RPC.",
  },
];

/**
 * Curated SIMULATED demo portfolios for judges to test ExitLens analytical capabilities
 * immediately without needing an API key or private wallet.
 * All simulated datasets are explicitly flagged with `isSimulated = true` in the UI.
 */
export const SIMULATED_PORTFOLIOS: Record<string, SimulatedPortfolioPreset> = {
  "long-tail-treasury": {
    id: "long-tail-treasury",
    label: "Long-Tail Treasury",
    badge: "SIMULATED DEMO",
    description:
      "Illustrates a $485K nominal Solana DAO portfolio heavily exposed to thin-liquidity long-tail tokens where paper value diverges sharply from exitable value.",
    address: "SimLongTailTreasury111111111111111111111111",
    holdings: [
      {
        mint: "SimTailA1111111111111111111111111111111111",
        program: "spl-token",
        symbol: "AEROX",
        name: "AeroX Protocol (Simulated)",
        amount: 1_920_000,
        decimals: 6,
        tokenAccountCount: 1,
      },
      {
        mint: "SimTailB2222222222222222222222222222222222",
        program: "token-2022",
        symbol: "DRIFTNET",
        name: "DriftNet AI (Simulated)",
        amount: 415_000,
        decimals: 6,
        tokenAccountCount: 1,
      },
      {
        mint: NATIVE_SOL_MINT,
        program: "native",
        symbol: "SOL",
        name: "Solana",
        amount: 460,
        decimals: 9,
        tokenAccountCount: 1,
      },
      {
        mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        program: "spl-token",
        symbol: "USDC",
        name: "USD Coin",
        amount: 64_500,
        decimals: 6,
        tokenAccountCount: 1,
      },
      {
        mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
        program: "spl-token",
        symbol: "JUP",
        name: "Jupiter",
        amount: 32_000,
        decimals: 6,
        tokenAccountCount: 1,
      },
      {
        mint: "SimUnpriced3333333333333333333333333333333",
        program: "spl-token",
        symbol: "GHOSTLP",
        name: "Unlisted Vesting Receipt (Simulated)",
        amount: 50_000,
        decimals: 6,
        tokenAccountCount: 1,
      },
    ],
    marketData: {
      "SimTailA1111111111111111111111111111111111": {
        mint: "SimTailA1111111111111111111111111111111111",
        symbol: "AEROX",
        name: "AeroX Protocol (Simulated)",
        priceUsd: 0.11,
        volume24hUsd: 41_200,
        marketCapUsd: 11_000_000,
        priceChange24hPct: -4.2,
        poolReserveUsd: 195_000,
        liquiditySource: "geckoterminal-reserve",
        sourceEndpoint: "simulated-demo-dataset",
      },
      "SimTailB2222222222222222222222222222222222": {
        mint: "SimTailB2222222222222222222222222222222222",
        symbol: "DRIFTNET",
        name: "DriftNet AI (Simulated)",
        priceUsd: 0.24,
        volume24hUsd: 26_500,
        marketCapUsd: 9_600_000,
        priceChange24hPct: 8.7,
        poolReserveUsd: 118_000,
        liquiditySource: "geckoterminal-reserve",
        sourceEndpoint: "simulated-demo-dataset",
      },
      [NATIVE_SOL_MINT]: {
        mint: NATIVE_SOL_MINT,
        symbol: "SOL",
        name: "Solana",
        priceUsd: 195.0,
        volume24hUsd: 3_800_000_000,
        marketCapUsd: 92_000_000_000,
        priceChange24hPct: 2.1,
        poolReserveUsd: 145_000_000,
        liquiditySource: "geckoterminal-reserve",
        sourceEndpoint: "simulated-demo-dataset",
      },
      EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: {
        mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        symbol: "USDC",
        name: "USD Coin",
        priceUsd: 1.0,
        volume24hUsd: 4_100_000_000,
        marketCapUsd: 39_000_000_000,
        priceChange24hPct: 0.0,
        poolReserveUsd: 210_000_000,
        liquiditySource: "geckoterminal-reserve",
        sourceEndpoint: "simulated-demo-dataset",
      },
      JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN: {
        mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
        symbol: "JUP",
        name: "Jupiter",
        priceUsd: 0.88,
        volume24hUsd: 112_000_000,
        marketCapUsd: 1_200_000_000,
        priceChange24hPct: 1.4,
        poolReserveUsd: 18_400_000,
        liquiditySource: "geckoterminal-reserve",
        sourceEndpoint: "simulated-demo-dataset",
      },
    },
  },
  "balanced-defi": {
    id: "balanced-defi",
    label: "Liquid Institutional",
    badge: "SIMULATED DEMO",
    description:
      "Demonstrates a conservative Solana desk allocation concentrated in deep blue-chip pools (SOL, USDC, JitoSOL, JUP) with minimal exit slippage.",
    address: "SimInstitutionalDesk2222222222222222222222",
    holdings: [
      {
        mint: NATIVE_SOL_MINT,
        program: "native",
        symbol: "SOL",
        name: "Solana",
        amount: 950,
        decimals: 9,
        tokenAccountCount: 1,
      },
      {
        mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        program: "spl-token",
        symbol: "USDC",
        name: "USD Coin",
        amount: 165_000,
        decimals: 6,
        tokenAccountCount: 1,
      },
      {
        mint: "J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn",
        program: "spl-token",
        symbol: "JitoSOL",
        name: "Jito Staked SOL",
        amount: 380,
        decimals: 9,
        tokenAccountCount: 1,
      },
      {
        mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
        program: "spl-token",
        symbol: "JUP",
        name: "Jupiter",
        amount: 42_000,
        decimals: 6,
        tokenAccountCount: 1,
      },
    ],
    marketData: {
      [NATIVE_SOL_MINT]: {
        mint: NATIVE_SOL_MINT,
        symbol: "SOL",
        name: "Solana",
        priceUsd: 195.0,
        volume24hUsd: 3_800_000_000,
        marketCapUsd: 92_000_000_000,
        priceChange24hPct: 2.1,
        poolReserveUsd: 145_000_000,
        liquiditySource: "geckoterminal-reserve",
        sourceEndpoint: "simulated-demo-dataset",
      },
      EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: {
        mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        symbol: "USDC",
        name: "USD Coin",
        priceUsd: 1.0,
        volume24hUsd: 4_100_000_000,
        marketCapUsd: 39_000_000_000,
        priceChange24hPct: 0.0,
        poolReserveUsd: 210_000_000,
        liquiditySource: "geckoterminal-reserve",
        sourceEndpoint: "simulated-demo-dataset",
      },
      J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn: {
        mint: "J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn",
        symbol: "JitoSOL",
        name: "Jito Staked SOL",
        priceUsd: 218.0,
        volume24hUsd: 68_000_000,
        marketCapUsd: 2_800_000_000,
        priceChange24hPct: 2.2,
        poolReserveUsd: 94_000_000,
        liquiditySource: "geckoterminal-reserve",
        sourceEndpoint: "simulated-demo-dataset",
      },
      JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN: {
        mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
        symbol: "JUP",
        name: "Jupiter",
        priceUsd: 0.88,
        volume24hUsd: 112_000_000,
        marketCapUsd: 1_200_000_000,
        priceChange24hPct: 1.4,
        poolReserveUsd: 18_400_000,
        liquiditySource: "geckoterminal-reserve",
        sourceEndpoint: "simulated-demo-dataset",
      },
    },
  },
};
