# ExitLens

> **Your portfolio is worth what you can actually exit.**

ExitLens is a Solana portfolio liquidity and exit-risk intelligence platform built for the **Long Tail Hackathon** (CoinGecko & Superteam, December 2026). It measures the gap between nominal paper valuation (`spot price × balance`) and estimated exitable value across real Solana holdings, CoinGecko market & DEX liquidity data, concentration metrics, and adverse market stress scenarios.

---

## Core Capabilities (Mission 01)

- **Read-Only Solana Wallet Inspection**: Strict 32-byte Ed25519 Base58 public address validation (`src/lib/solana/validation.ts`) that explicitly blocks private key arrays, secret keys, and mnemonic seed phrases.
- **Live Solana RPC Integration**: Parallel `getBalance` + `getTokenAccountsByOwner` queries covering native `SOL`, Legacy SPL Token (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`), and Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) accounts (`src/lib/solana/rpc.ts`).
- **Server-Side CoinGecko Integration**: Enriches assets with USD spot prices, 24h volume, and Onchain DEX pool reserves (`total_reserve_in_usd`) via `/api/v3/onchain/networks/solana/tokens/multi/{addresses}` and `/api/v3/simple/price`, with a 60-second TTL cache (`src/lib/coingecko/client.ts`).
- **Conservative Liquidity & Stress Model**: Separates confirmed on-chain balances from conservative constant-product slippage estimates across **Normal**, **Stressed (-45% depth)**, and **Crisis (-75% depth)** regimes (`src/lib/analytics/exit-model.ts`). Total pool TVL is never presented as guaranteed exit capacity.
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
