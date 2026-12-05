# ExitLens

[Open ExitLens](https://exitlens-o66c.onrender.com/) · [Synthetic demo](https://exitlens-o66c.onrender.com/dashboard?demo=long-tail-treasury) · [Sample A4 report](docs/report.pdf)

Render Free sleeps after inactivity. Allow a minute for the first request.

> **Your portfolio is worth what you can actually exit.**

ExitLens is a Solana portfolio liquidity and exit-risk intelligence platform built for the **Long Tail Hackathon** (CoinGecko & Superteam, December 2026). It measures the gap between nominal paper valuation (`spot price × balance`) and estimated exitable value across real Solana holdings, CoinGecko market & DEX liquidity data, concentration metrics, and adverse market stress scenarios.

---

## Judge walkthrough

Choose **Live · SAMO & SOL**, select SAMO and compare sizes. Inspect the 100% point, open the pool list and print the Share Report. Switch to SOL to inspect flagged pools. **Sim · Long-Tail Treasury** runs without external API access.

![Mainnet exit curve](docs/desk.png)

<img src="docs/mobile.png" width="350" alt="Mobile liquidity report"/>

## Architecture and methodology

Next.js route handlers under `src/app/api` keep credentials server-side. `src/lib` validates accounts and builds reports. Dashboard components request quotes and pools on demand. [Solana RPC](https://solana.com/docs/rpc) supplies balances, CoinGecko and GeckoTerminal supply market data, and [Jupiter](https://developers.jup.ag/docs/swap) supplies independent conversion estimates.

For position P and D = half eligible pool TVL × 1/0.55/0.25, modeled proceeds are P × D/(D+P) × (1−shock). Shocks are 0/5/15%, one tenth for registered stables. USDC requires no conversion or depth and only receives hypothetical USD depreciation. Four asymmetric pools are flagged by address and excluded from modeled depth. See PROJECT_STATE.md.

Promotional CoinGecko access expires December 31, 2026. Set COINGECKO_PROMO_END to 2027-01-01T00:00:00Z for automatic keyless fallback. Pool coverage can disappear. Use Node 24 and one process. Limits and caches reset on restart and are not distributed.

Use the live SOL & Long Tail preset or enter a funded system address. Mainnet getAccountInfo rejects mint, token, executable, data and absent accounts before portfolio lookup. Account ownership by the System Program does not prove signing control. The former 7xKX…gAsU example is the SAMO mint.

- Exit Simulator and Exit Curve request Jupiter Swap V2 indicative orders without taker. Compare 10/25/50/100% in integer units, select a bar to inspect its timestamp and gap. USDC is a reference balance. Independent snapshots cannot be added.
- DEX Intelligence loads up to five CoinGecko pools on demand. TVL is not active liquidity. Live tools stay disabled on synthetic presets.
- Share Report prints through the browser and copies a short summary locally. Liquidity Map ranks modeled USD impact before shocks. Scenario charts cover only the modeled basis. Coverage uses known nominal as denominator. Missing prices or depth suppress the overall grade.
- Per-process quotas apply. No signing, transaction execution, database or social posting.

## Core Capabilities

- **Read-Only Solana Wallet Inspection**: Strict 32-byte Ed25519 Base58 public address validation (`src/lib/solana/validation.ts`) that explicitly blocks private key arrays, secret keys, and mnemonic seed phrases.
- **Live Solana RPC Integration**: Parallel `getBalance` + `getTokenAccountsByOwner` queries covering native `SOL`, Legacy SPL Token (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`), and Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) accounts (`src/lib/solana/rpc.ts`).
- **Server-Side CoinGecko Integration**: Enriches assets with USD spot prices, 24h volume, and Onchain DEX pool reserves (`reserve_in_usd` of the first eligible included pool paired with wrapped SOL, USDC or USDT) via `/api/v3/onchain/networks/solana/tokens/multi/{addresses}` and `/api/v3/simple/price`, with a 60-second TTL cache (`src/lib/coingecko/client.ts`).
- **Hypothetical Liquidity & Stress Model**: Separates confirmed on-chain balances from hypothetical balanced constant-product slippage estimates across **Normal**, **Stressed (-45% depth)**, and **Crisis (-75% depth)** regimes (`src/lib/analytics/exit-model.ts`). Active ticks, bins, fees and routing are unknown. Unpriced assets are excluded. Missing depth for any priced asset suppresses aggregate exit and grade.
- **Explicitly Labeled Judge Demos**: Includes synthetic demo portfolios (`SIMULATED DEMO`) for immediate walkthroughs alongside live mainnet wallet lookups.
- **Responsive Terminal & Methodology UI**: Built with Next.js App Router, TypeScript, Tailwind CSS, Recharts, and Lucide Icons across `/`, `/dashboard`, and `/methodology`.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript
- **Styling & UI**: Tailwind CSS v4 + custom dark institutional primitives + Lucide Icons
- **Charts**: Recharts
- **Solana**: Native JSON-RPC (`fetch`) + `bs58` public key validation
- **Market Data**: CoinGecko API v3 (Demo / Pro / Keyless fallback)
- **Testing**: Vitest

---

## Environment Setup

1. Copy `.env.example` to `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

2. Configure your variables in `.env.local` (never commit `.env.local`; it is excluded by `.gitignore`):

   ```env
   SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
   COINGECKO_API_KEY=your_coingecko_demo_or_pro_key
   COINGECKO_API_TIER=demo
   ```

   - **Without `COINGECKO_API_KEY`**: ExitLens automatically falls back to keyless `/api/v3/simple/price` for core mapped assets (e.g., `SOL`, `USDC`, `JUP`), and transparently flags that Onchain DEX reserve depth (`/onchain/networks/solana/tokens/multi`) requires a free Demo API key (`x-cg-demo-api-key`, 100 calls/min).
   - **With `COINGECKO_API_KEY`**: Set `COINGECKO_API_TIER=demo` (uses `api.coingecko.com` + `x-cg-demo-api-key`) or `COINGECKO_API_TIER=pro` (uses `pro-api.coingecko.com` + `x-cg-pro-api-key`).

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run unit tests
npm test

# Type-check & lint
npm run typecheck
npm run lint

# Production build
npm run build
```

Open [http://localhost:3000](http://localhost:3000).

---

## Data Attribution & Security Notice

- **Market & DEX Liquidity Data**: Powered by [CoinGecko API](https://www.coingecko.com/en/api) and on-chain DEX data via [GeckoTerminal](https://www.geckoterminal.com).
- **Security**: ExitLens is strictly read-only. It never requests seed phrases, private keys, or transaction signatures.
