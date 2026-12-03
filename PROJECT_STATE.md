# PROJECT_STATE.md — ExitLens

**Last Updated**: 2026-12-03
**Current Phase**: Mission 01 — Foundation, Architecture, Core Integrations & Functional Terminal
**Slogan**: *Your portfolio is worth what you can actually exit.*

---

## 1. Architecture Overview

ExitLens is structured as a Next.js 16 (App Router) full-stack TypeScript application with strict separation between server-side external integrations, deterministic financial modeling, and client visualization:

```
src/
├── app/
│   ├── api/
│   │   ├── analyze/route.ts     # Unified analysis endpoint (live wallet or explicit simulated demo)
│   │   └── health/route.ts      # Safe diagnostics (RPC host, CoinGecko tier & key status boolean)
│   ├── dashboard/page.tsx       # Interactive ExitLens Terminal (Suspense-wrapped for Next 16)
│   ├── methodology/page.tsx     # Transparent formulas, RPC & CoinGecko docs, env setup
│   ├── globals.css              # Dark obsidian/graphite theme tokens & tabular numeric utilities
│   ├── icon.svg                 # Custom ExitLens SVG favicon
│   ├── layout.tsx               # Root layout with Geist + Geist Mono typography
│   └── page.tsx                 # Landing page with inline address launcher & simulated preview
├── components/
│   ├── brand/ExitLensLogo.tsx   # Custom vector mark + wordmark
│   ├── dashboard/
│   │   ├── ConcentrationChart.tsx
│   │   ├── DashboardTerminal.tsx
│   │   └── ScenarioChart.tsx
│   ├── landing/HeroWalletLauncher.tsx
│   ├── layout/{SiteHeader,SiteFooter}.tsx
│   └── ui/{badge,button,card,input}.tsx
└── lib/
    ├── analytics/exit-model.ts  # Constant-product slippage, depth stress, HHI, grade & risk tiers
    ├── coingecko/client.ts      # Server-side CoinGecko client (Pro / Demo / Keyless fallback + 60s cache)
    ├── demo/portfolios.ts       # Explicitly labeled SIMULATED presets + verified live sample wallets
    └── solana/{rpc,tokens,validation}.ts
```

---

## 2. Key Technical & Analytical Decisions

1. **Direct Solana JSON-RPC + `bs58` Validation**:
   - Avoided heavy client-side wallet-adapter bundles in Mission 01 since ExitLens is strictly read-only and never signs transactions.
   - `validateSolanaAddress` enforces exact 32-byte Ed25519 Base58 decoding and proactively detects/blocks mnemonic phrases, JSON byte arrays, and 64-byte secret keys.
   - `fetchSolanaWalletSnapshot` queries `getBalance` plus `getTokenAccountsByOwner` for **both** Legacy SPL (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`) and Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) in parallel.
2. **Official CoinGecko API Verification & Tiered Client**:
   - Verified live against `api.coingecko.com/api/v3`:
     - `/api/v3/onchain/networks/solana/tokens/multi/{addresses}` returns HTTP `401` without an API key, and unlocks GeckoTerminal `total_reserve_in_usd` when `COINGECKO_API_KEY` is provided (`x-cg-demo-api-key` for Demo tier or `x-cg-pro-api-key` for Pro tier).
     - `/api/v3/simple/token_price/solana` without a key enforces a 1-address-per-request limit (`error_code: 10012`).
     - `/api/v3/simple/price?ids=...` operates cleanly keyless for mapped Solana ecosystem IDs (`solana`, `usd-coin`, `tether`, `jupiter-exchange-solana`, etc.).
   - Implemented a 60-second server-side TTL cache matching CoinGecko Demo tier update cadence.
3. **Mathematical Integrity & Anti-Fabrication Guardrails**:
   - Total pool TVL (`poolReserveUsd`) is halved (`* 0.5`) to approximate quote-side AMM capacity, then scaled by scenario depth (`1.0`, `0.55`, `0.25`) before computing constant-product impact `p / (depth + p)`.
   - Tokens without CoinGecko price matches are preserved as `Unpriced` (`null`) rather than assigned fabricated prices.
   - Synthetic judge walkthrough datasets carry `isSimulated: true`, `SIMULATED PORTFOLIO` banners, and synthetic warning banners.

---

## 3. Mission 01 Progress

- [x] Next.js 16 + TypeScript + Tailwind v4 + Recharts + Lucide + Vitest initialized
- [x] Local Git repository initialized with `.env*` protection and `.env.example`
- [x] Original ExitLens branding, SVG logo, and favicon (`src/app/icon.svg`)
- [x] Professional English landing page (`/`), interactive dashboard (`/dashboard`), and methodology (`/methodology`)
- [x] Strict Base58 32-byte Solana address validation + security rejections
- [x] Live Solana RPC balance & SPL/Token-2022 reader
- [x] Server-side CoinGecko integration layer with Demo/Pro/Keyless support + 60s cache
- [x] Loading, error, empty-wallet, and success UI states
- [x] `README.md` and `PROJECT_STATE.md`
- [x] Unit tests, typecheck, lint, production build, and live browser verification (desktop & mobile)

---

## 4. Pending Features & Next Missions

1. **Real-Key CoinGecko Validation**: Configure a free CoinGecko Demo API key in `.env.local` to validate `/onchain/networks/solana/tokens/multi/{addresses}` against long-tail SPL tokens end-to-end.
2. **Pool-Level Drilldown & Top DEX Pools**: Fetch `/onchain/networks/solana/tokens/{address}/pools` to show specific Raydium / Orca / Meteora pool concentration and LP depth per token.
3. **Shareable Report URLs / Exportable PDF & Social Cards**: Persistent/encoded report snapshot URLs, printable executive risk sheet, and X/Twitter thread export for the hackathon media angle.
4. **Expanded Token Registry / Jupiter Strict Metadata Lookup**: Resolve names/symbols/logos for unlisted long-tail mints automatically when CoinGecko on-chain returns sparse metadata.
5. **Custom Stress Controls & Holding-Period Liquidation Horizon**: Allow treasuries to simulate multi-day TWAP liquidation vs. immediate market dump, and test custom shock sliders.
6. **Playwright E2E Suite**: Automated regression tests for landing, validation error states, and terminal charts.
