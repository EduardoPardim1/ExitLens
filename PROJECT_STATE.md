# PROJECT_STATE.md — ExitLens

**Last Updated**: 2026-12-08
**Current Phase**: Mission 05+ — Final Pre-Submission Polish & Documentation

## Final Pre-Submission Update (2026-12-08)

- **Jupiter `priceImpact` verification**: Verified raw `GET https://api.jup.ag/swap/v2/order` output for `223,550,651 SAMO` (`priceImpact` is returned as signed percentage points `-44.9013`, `priceImpactPct` as decimal ratio `"-0.449013"`). Confirmed `src/app/api/quote/route.ts` (`d.priceImpact / 100`) and `formatPct(quote?.impact, 4)` (`value * 100 + "%"`) are mathematically exact (e.g., `-45.2663%`). The `-0.4527%` figure in an earlier summary was a manual unit-reading typo of the already-normalized JSON ratio `-0.452663`, not a code bug.
- **Official CoinGecko & GeckoTerminal attribution**: Downloaded unmodified dark-background SVG lockups from CoinGecko Brand Kit (`public/brand/coingecko-api-dark.svg`, `public/brand/geckoterminal-dark.svg`) and rendered them via `DataAttribution` in `SiteFooter`, `DashboardTerminal`, and `PositionTools` with links and required attribution labels.
- **Final README & Muse screenshots**: Updated `README.md` from Muse's final submission pack, added all 4 screenshots under `docs/screenshots/` (`live-simulator.jpg`, `exit-curve-pools.jpg`, `simulated-treasury.jpg`, `methodology.jpg`), preserved all technical caveats (`Unknown Risk`, unpriced assets, excluded pools, rate limits, `COINGECKO_PROMO_END`, Render cold start), and verified `How CoinGecko API is used`, `How Solana is used`, `How Jupiter is used`, `Methodology`, `What was built from 1 December 2026`, `Getting started`, and `API limits and operational notes`.
- **License status**: No `LICENSE` file exists in the repository; none was added pending explicit owner authorization.

## Release evidence

JD2yM9QMWmkVWAcBW4AAF5m9xAS55yak2Yi67S5n16ho was system-owned, empty data, non-executable at slot 477541097. 10.000021001 SOL, 223550651 SAMO. Dec 4 indicative full SAMO output 28524.909627 USDC. One unpriced asset, Unknown Risk. See docs/report.pdf and desktop/mobile screenshots.

Dec 4 CoinGecko Pro Solana wrapped SOL pools page 1, original reserve_in_usd and separate mainnet Raydium CLMM vault snapshots. Pool prefixes below identify full addresses in client.ts. Four distinct SPL mints labeled MONERO, six decimals versus nine for wSOL. USD TVL is already denominated in dollars. Large marked token balances can dominate TVL. No backing or active range verified. Preserve values and exclude these addresses from balanced depth.

| Pool | Base mint prefix | Reported USD | Vault wSOL |
|---|---|---:|---:|
| EmcrVz | 4ZVn4s | 1960435358.2869 | 4104.764897268 |
| 4Xt18R | CBQybB | 1765808033.1779 | 2.013684471 |
| 2aFRSA | BfMCHv | 1152351293.7947 | 0.008235188 |
| BgnB7g | 8rhHmv | 1927811221.5274 | 4499.851500758 |

Live guard per process: three concurrent requests, 60/min overall, 16/min per last Render forwarded IP (shared fallback). Provider budgets and cooldowns remain, CoinGecko capped at 500/day in memory. Restarts reset counters. No distributed or persistent enforcement. Promotional access ends Dec 31, 2026.

## Submission checklist

- [x] 19 tests, types, lint, production build, live and synthetic routes, desktop/mobile, A4 selected quote.
- [x] Review public files, history, screenshots and sample HTTP responses.
- [x] Public https://github.com/EduardoPardim1/ExitLens and https://exitlens-o66c.onrender.com on a dedicated Hobby workspace, Node 24 Free, no card. Dec 5 public API slot 477739677, two priced and one unpriced, full SAMO indicative output 28611.610633 USDC. Five SOL pools included three previously verified anomalies and a new billion-dollar pool. A separate size warning does not imply verified imbalance. Eight HTTP checks passed without key matches.
- [ ] Recheck after idle sleep before judging. Startup can take about a minute.
- [x] Attach screenshots and updated README from Muse final submission pack (`docs/screenshots/*.jpg`, `README.md`)
- [ ] Owner decision on adding an open-source `LICENSE` file (currently absent -> HTTP 404 on GitHub)
- [ ] Warm up Render Free deployment (~1 min), publish Muse final video (`video/ExitLens-Demo-3min-v3-final.mp4`) as Unlisted on YouTube, verify deadline on Superteam listing, and submit manually by owner

Earlier mission notes below are historical.

## Mission 04 handoff

Final checks passed with 18 Vitest tests, typecheck, lint and production build. Browser inspection preceded the coverage formatting regression fix.

- Correction to Missions 02/03. Former preset #1 (7xKX…gAsU) is an initialized SPL mint, 82 bytes, nine decimals, no mint or freeze authority, slot 477480831. Metaplex account 34rrn4k94sP69H2cC7CNDK4J34vX4j17EYDpTvSGUmF2 matches the mint and names Samoyed Coin / SAMO. Previous quotes and screenshots for that address do not demonstrate a spendable wallet.
- Only vines…KPTg remains. System Program, zero data, non-executable at slot 477480833. Every live analysis now checks getAccountInfo. Unsupported account types return 422. Signing control is unknown.
- PositionTools reuses the quote cache, spaces four requests and stops on 429. Pool panel uses CoinGecko page 1, five rows, 60s cache, six requests/minute within the shared provider budget. ShareReport includes print CSS, local X copy and Liquidity Map ranked by nominal × modeled impact before shock.
- scenarioComparison now describes modeled subsets. Missing prices or depth suppress overall grade. Coverage near 100% stays visibly partial.
- Production browser, 18:55 UTC. SOL 10/25/50/100% returned 0.248741/0.621424/1.242114/2.485295 USDC independently. Five pools, three unpriced assets, one priced without depth. Copy confirmed. Demo labeled synthetic, live tools disabled. Curve.png and Map.png are browser crops. PDF pagination remains unverified.
**Slogan**: *Your portfolio is worth what you can actually exit.*

---

## Mission 03 handoff · 2026-12-04

- Dashboard ExitSimulator calls GET /api/quote on demand. Server requests Jupiter /swap/v2/order without taker, verifies amounts and mints, rejects transactions. USDC is identity. SOL and wrapped balances share a mint. RPC integer strings and BigInt preserve exact slices, rounded down. USD metrics use approximate floating point and CoinGecko USDC spot. Jupiter priceImpact is signed percentage points, divided by 100 before formatting.
- Live coverage is comparable slice nominal / known nominal. No quote aggregation. Stress subtotal covers positions with prices and eligible reserves only. Snapshots can age on screen. Shared routes, transfer restrictions, fees and active ranges remain limitations.
- Per-process rolling limits per minute: 8 analyses, 24 CoinGecko calls, 20 Jupiter calls with 1.5s spacing. Provider 429 cooldown 60s. Quote timeout 9s and cache 30s. Extra pools page 1 for up to three registered mints lacking eligible included pools. Add distributed quotas before scaling.
- Production mainnet preset #1 slot 477446646. At 16:48 UTC the full SOL and SAMO positions returned 4635.999032 and 290.442548 USDC independently. USDC balance 44.449402 unchanged. Eligible SOL/USDC TVL $16,861,286.98. No Jupiter blockage. Browser at 16:51 UTC: SAMO 25% returned 72.830783 USDC, impact −0.6163%, gap $0.62. 57 unpriced, incomplete reserves, aggregate grade unavailable. Simulator.png and Coverage.png show the same snapshot.
- 16 tests, typecheck, lint, production build and browser checks passed. Prior mission findings below are historical.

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
2. **Live verification on 2026-12-04**
   - Local Pro credentials authenticated. GET /api/v3/key returned HTTP 200 and plan Other. Analyst branding remains unverified. The analyze GET handler ran in-process through NextRequest using real mainnet RPC and Pro requests (temporary smoke test removed). /simple/price, /onchain/networks/solana/tokens/multi?include=top_pools and /simple/token_price/solana returned HTTP 200. Cache TTL is 60 seconds.
   - Both live presets returned HTTP 200 for getBalance and both token programs. These are snapshots, not fixtures.

   | Preset | Slot | Native SOL | Priced / unpriced |
   |---|---:|---:|---:|
   | 7xKX…AsU | 477341232 | 72.027437245 | 28 / 57 |
   | vines…PTg | 477341250 | 0.039869364 | 5 / 3 |

   - Reported pool TVL was $83,079.28 for SAMO/USDC (Orca) and $30,166.94 for SMOG/SOL (Raydium). No eligible SOL or USDC pool in the included lists. Both aggregate exits and grades were unavailable. This does not establish absence of liquidity.
   - Git ignores .env.local. No literal key found in 46 tracked files, 28 existing static assets or sampled analysis responses. Client guarded by server-only, header authentication, redirects blocked and generic network errors. Health exposes configuration only.
3. **Model and API contract**
   - Prefer mapped spot prices. Use the first included top pool with positive reserve_in_usd and a verified counterasset mint (wrapped SOL, USDC or USDT). Native SOL uses wrapped SOL. Aggregate token reserves and volume are excluded from depth. The first unfiltered SOL pool was MONERO/SOL.
   - Hypothetical balanced x*y=k at spot. For nominal P and D = pool TVL × 0.5 × scenario factor, average impact is P/(D+P). Proceeds are P × D/(D+P) × (1−shock), bounded by D without recovery floors. Depth factors are 1/0.55/0.25, shocks 0/5/15%, scaled to 10% for registered stables. These are assumptions. Concentrated ticks/bins, fees, trading restrictions and shared routes are unmodeled. No execution guarantee or lower bound.
   - Unpriced holdings are excluded from totals and grade with a warning. Priced holdings without eligible reserves retain nominal value and have unknown risk. Aggregate exit, haircut, exposure, recovery and grade are null if any priced holding lacks depth or none are priced. Per-asset estimates remain visible.
   - Landing and dashboard share long-tail-treasury, stressed and the same report engine. Synthetic priced subtotal $493,160.00, estimated exit $239,613.56, one unpriced holding.
   - Mission 02 checks passed: 14 Vitest tests, typecheck, git diff --check and live handler smoke. No new production build or browser run.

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

- [ ] Confirm Analyst entitlement in the account dashboard. Prioritize additional eligible SOL/stable pools and active liquidity or read-only quotes before claiming execution accuracy. Review API request limits before public deployment.
- [ ] Pool-Level Drilldown & Top DEX Pools list (`/onchain/networks/solana/tokens/{address}/pools`) & historical OHLCV volatility metrics
3. **Shareable Report URLs / Exportable PDF & Social Cards**: Persistent/encoded report snapshot URLs, printable executive risk sheet, and X/Twitter thread export for the hackathon media angle.
4. **Expanded Token Registry / Jupiter Strict Metadata Lookup**: Resolve names/symbols/logos for unlisted long-tail mints automatically when CoinGecko on-chain returns sparse metadata.
5. **Custom Stress Controls & Holding-Period Liquidation Horizon**: Allow treasuries to simulate multi-day TWAP liquidation vs. immediate market dump, and test custom shock sliders.
6. **Playwright E2E Suite**: Automated regression tests for landing, validation error states, and terminal charts.
