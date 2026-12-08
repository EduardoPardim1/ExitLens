# ExitLens

[![Live Demo](https://img.shields.io/badge/Live%20Demo-exitlens--o66c.onrender.com-emerald)](https://exitlens-o66c.onrender.com/)
[![GitHub](https://img.shields.io/badge/GitHub-EduardoPardim1%2FExitLens-blue)](https://github.com/EduardoPardim1/ExitLens)
[![Hackathon](https://img.shields.io/badge/Hackathon-Long%20Tail%20%7C%20CoinGecko%20%C3%97%20Superteam-emerald)](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/)
[![Track](https://img.shields.io/badge/Track-Analytics%2C%20Data%20%26%20Media-darkgreen)](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/)

> **Your portfolio is worth what you can actually exit.**

ExitLens measures the gap between a Solana portfolio's nominal paper value (`spot price × balance`) and its estimated exitable value — using real onchain holdings, CoinGecko market and DEX liquidity data, concentration metrics, indicative Jupiter quotes, and stress scenarios.

**Live app:** https://exitlens-o66c.onrender.com/
**Repository:** https://github.com/EduardoPardim1/ExitLens
**Sample A4 report:** [docs/report.pdf](docs/report.pdf)

> Note: the live app runs on Render's Free tier, which sleeps after inactivity. Allow ~1 minute for the first load (cold start).

---

## What it does

Paste a public Solana wallet address and ExitLens:

1. Reads real holdings — native SOL, Legacy SPL, and Token-2022 — via Solana JSON-RPC.
2. Prices them with CoinGecko market and onchain data, including top DEX pools and reserves.
3. Estimates how much of the paper value could actually be exited under Normal, Stressed, and Crisis scenarios.
4. Shows concentration risk (HHI), the Exit Curve, a Liquidity Map, DEX Intelligence, and scenario charts.
5. Simulates exits of 10%, 25%, 50%, and 100% of a position, with indicative Jupiter Swap V2 quotes.
6. Generates a Share Report (print-friendly A4 / PDF + local copy for X) so the result can be shared and verified.

### Features

- **Exit Simulator** — 10 / 25 / 50 / 100% exit slices with indicative Jupiter Swap V2 quotes in integer base units.
- **Exit Curve** — independent Jupiter indicative quotes at 10 / 25 / 50 / 100%. Each point is its own snapshot at its own timestamp; snapshots cannot be added together. Depending on pool depth and routing, the recoverable share can decrease as the sale size increases, though this behavior is not universal across all tokens or routing states.
- **DEX Intelligence** — up to 5 CoinGecko pools on demand per token, highlighting large reported TVL (`≥ $1B`) and flagged reserve anomalies.
- **Liquidity Map** — ranks modeled USD impact losses before market shock (excluding USDC and unmodeled holdings), with bars scaled to the largest loss.
- **Scenario charts** — Normal / Stressed (-45% depth) / Crisis (-75% depth) across the modeled subset.
- **Share Report** — print-friendly report + local X copy.
- **Methodology page** — every formula, assumption, and limit documented in `/methodology`.
- **Mobile responsive** — full analysis on desktop and phone.

## Screenshots

All screenshots are real captures of the live and synthetic views of the application (Dec 5, 2026).

![Exit Simulator — live preset SAMO & SOL, SAMO historical snapshot 26,830.288918 USDC (about $26,818.73) at Dec 5, 2026, 20:31 UTC](docs/screenshots/live-simulator.jpg)

![Exit Curve (independent snapshots) and DEX Intelligence pools — live, Dec 5, 2026](docs/screenshots/exit-curve-pools.jpg)

![Sim · Long-Tail Treasury — SIMULATED DEMO: priced subtotal $493,160.00, Stressed modeled subtotal $239,685.16, Unknown Risk](docs/screenshots/simulated-treasury.jpg)

![Methodology page — every formula, assumption and limit](docs/screenshots/methodology.jpg)

## Judge walkthrough — see the value in 3 minutes

1. **Open the live app** — https://exitlens-o66c.onrender.com/ (allow ~1 min for Render Free cold start).
2. **Load the Live preset (`Live · SAMO & SOL`).** You will see nominal paper value vs. estimated exitable value, and the aggregate grade — or `Unknown Risk` when price or depth data is missing (the grade is suppressed rather than invented).
3. **Stress it.** Switch between Normal, Stressed, and Crisis scenarios and watch the modeled exit value move. The aggregate grade stays `Unknown Risk` whenever any priced asset lacks depth or unpriced holdings exist.
4. **Simulate an exit.** Run the Exit Simulator at 10 / 25 / 50 / 100% and compare the indicative Jupiter quote for each slice.
5. **Inspect the pools.** Open DEX Intelligence and the Liquidity Map to see the CoinGecko pools and reserves behind the number. Switch to `SOL` to inspect flagged / ≥ $1B TVL pools.
6. **Verify the maths.** Open `/methodology` — every formula is documented there, including all assumptions and limits.
7. **Share it.** Generate the Share Report (`Print / Save PDF` or `Copy for X`).

**Live demo wallet:** `JD2yM9QMWmkVWAcBW4AAF5m9xAS55yak2Yi67S5n16ho` — public system-owned account (`getAccountInfo` verified, zero data, non-executable; ownership by the System Program does not imply signing control). Held `10.000021001 SOL` + `223,550,651 SAMO` at slot `477541097` (Dec 4). Note that `7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU` is the SAMO SPL token mint (not a wallet) and is rejected with HTTP `422`.

**Historical SAMO example (December 5, 2026, 20:31 UTC):** In the historical snapshot shown in the demo video and `live-simulator.jpg`, the **SAMO position** (`223,550,651 SAMO`) showed:
- **Nominal value:** `$49,028.74`
- **Indicative quote:** `26,830.288918 USDC` (approximately `$26,818.73` at the CoinGecko USDC spot price at the time)
- **Difference:** `$22,210.01`
- **Gap:** `45.3%` of nominal value (Jupiter `priceImpact` `-45.1352%` at the same timestamp)
- *These figures are a historical snapshot from December 5, 2026, at 20:31 UTC — not current live prices and not executed trades.*

**Synthetic demo (`SIMULATED DEMO`):** *Sim · Long-Tail Treasury* is explicitly labelled **`SIMULATED DEMO`** in the app — priced subtotal `$493,160.00`, modeled Stressed exit `$239,685.16` (`48.6%` of nominal), with 1 unpriced holding (`Unknown Risk`). It runs without external API access. Simulated numbers are never presented as live onchain data.

---

## How CoinGecko API is used

CoinGecko data drives the core valuation and liquidity engine — it is not a decorative price ticker.

- **`/api/v3/simple/price`** — spot USD prices for native SOL and mapped ecosystem tokens (including USDC reference conversion for indicative quotes).
- **`/api/v3/onchain/networks/solana/tokens/multi/{addresses}?include=top_pools`** — onchain market data for Solana SPL & Token-2022 mints (up to 50 addresses per batch on Analyst/Pro, 30 on Demo), including top DEX pools and `reserve_in_usd`.
- **`/api/v3/onchain/networks/solana/tokens/{address}/pools?page=1`** — used both to discover eligible SOL/USDC/USDT pairs when top pools are ineligible and to power the on-demand **DEX Intelligence** panel (top 5 pools).
- Requests are **server-side only**, with a **60-second TTL cache** and Pro / Demo / keyless fallback. Keyless `/api/v3/simple/price` covers core mapped assets (e.g., SOL, USDC, JUP); onchain DEX reserve depth requires an API key (`x-cg-demo-api-key` or `x-cg-pro-api-key`).
- **No API keys are committed** to this repository. See `.env.example`.
- Official CoinGecko API and GeckoTerminal attribution (logos, text, and links) is displayed alongside price and onchain DEX datasets in the footer, dashboard attribution panel, and DEX Intelligence panel.

---

## How Solana is used

Solana is the source of truth for account validity and real portfolio holdings.

- **Native JSON-RPC** (`getBalance` + `getTokenAccountsByOwner`) reads real wallet balances across native `SOL`, Legacy SPL (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`), and Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`).
- **Strict address & account validation:** accepts 32-byte Base58 Ed25519 public addresses only. Seed phrases, private keys, byte arrays, and EVM hex addresses are blocked. Mainnet `getAccountInfo` rejects token mints, token accounts, executable programs, non-empty data accounts, and absent accounts (`HTTP 422`) before portfolio lookup. System Program ownership does not prove signing control.
- **Read-only by design:** ExitLens never requests wallet connections, signatures, or transaction execution.

---

## How Jupiter is used

Jupiter Swap V2 provides independent, executable-style **indicative** conversion checks without executing or preparing any transaction.

- **Endpoint:** `GET https://api.jup.ag/swap/v2/order` queried server-side with `inputMint`, `outputMint` (`USDC`), and integer `amount` in base units — **without `taker`**.
- **Safety checks:** the backend verifies matching mints/amounts, rejects any payload containing `errorCode` or `transaction`, converts integer `outAmount` (6-decimal USDC), and normalizes Jupiter's signed `priceImpact` percentage points (`d.priceImpact / 100`) for display.
- **Independent slices:** **Exit Simulator** and **Exit Curve** evaluate `10%`, `25%`, `50%`, and `100%` slices independently with a 30-second cache. **USDC** requires no swap (`reference balance` only). Quotes are **indicative snapshots, not guaranteed execution prices**.

---

## Methodology

Hypothetical balanced constant-product estimate:

```text
effectiveDepth    = (poolReserveUsd * 0.50) * scenario.liquidityDepthFactor
estimatedSlippage = positionUsd / (effectiveDepth + positionUsd)
estimatedExitUsd  = positionUsd * (1 - estimatedSlippage) * (1 - effectiveShock)
```

- `positionUsd` (`P`) = position value at spot price.
- `effectiveDepth` (`D`) = half of the first eligible pool's `reserve_in_usd` (paired with wrapped SOL, USDC, or USDT), adjusted by scenario: `× 1.0` (**Normal**), `× 0.55` (**Stressed**, -45% depth), or `× 0.25` (**Crisis**, -75% depth).
- `effectiveShock` = `0%` / `5%` / `15%` across Normal / Stressed / Crisis (`10%` of that shock for registered stablecoins).

**USDC vs. USD:** Jupiter quotes are denominated in **USDC (the token)**; the dollar value shown alongside a quote uses the CoinGecko USDC spot price at analysis time. Modeled scenario exits (Normal / Stressed / Crisis) are **USD estimates**. USDC requires no swap or depth and receives only hypothetical USD depreciation.

**Limitations, Unknown Risk & Anomalous Pools:**
- **TVL is not active liquidity:** concentrated CLMM ticks/bins, swap fees, transfer restrictions, and shared cross-position routes are unmodeled. Execution can be better, worse, or impossible.
- **Unpriced & depth-less holdings (`Unknown Risk`):** unpriced assets are excluded from nominal subtotals (`null` rather than invented). If any priced holding lacks eligible pool depth (or zero holdings are priced), aggregate exit value, haircut, recovery ratio, and overall grade are suppressed and shown as **`Unknown Risk`**.
- **Anomalous pools excluded:** four asymmetric `MONERO / SOL` pools observed on December 4, 2026 (`EmcrVz...`, `4Xt18R...`, `2aFRSA...`, `BgnB7g...`) are excluded by address from modeled depth and flagged in DEX Intelligence; pools with reported TVL `≥ $1B` also trigger an explicit verification warning.

---

## What was built from 1 December 2026

ExitLens was built from scratch starting December 1, 2026, for the **Long Tail Hackathon** (CoinGecko × Superteam — Analytics, Data & Media track). All components were created during the hackathon window: the Next.js 16 application, strict Solana Base58 + `getAccountInfo` + SPL/Token-2022 RPC reader, server-side CoinGecko Pro/Demo/keyless integration with pool filtering, hypothetical stress model, Exit Simulator & Exit Curve (Jupiter Swap V2), DEX Intelligence, Liquidity Map, Share Report, Methodology documentation, automated Vitest suite, and Render deployment.

---

## Tech stack

- **Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide Icons**
- **Vitest** — unit and integration test suite
- **Solana JSON-RPC** (native `fetch` + `bs58`), **CoinGecko API** (market + onchain), **Jupiter Swap V2** (indicative quotes)

---

## Getting started

Requires **Node 24**.

```bash
git clone https://github.com/EduardoPardim1/ExitLens.git
cd ExitLens
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

### Environment variables

See `.env.example`. No real keys are included in this repository. Configure `.env.local` only for local runs and never commit it (`.env*` except `!.env.example` is ignored by `.gitignore`).

| Variable | Required | Purpose |
| --- | --- | --- |
| `SOLANA_RPC_URL` | No | Solana RPC endpoint (defaults to `https://api.mainnet-beta.solana.com`) |
| `COINGECKO_API_KEY` | No | Optional CoinGecko Demo or Pro/Analyst key (server-side only) |
| `COINGECKO_API_TIER` | No | `demo` (`api.coingecko.com` + `x-cg-demo-api-key`) or `pro` (`pro-api.coingecko.com` + `x-cg-pro-api-key`) |

### Scripts

```bash
npm run dev       # development server
npm run build     # production build
npm run start     # production server
npm run test      # Vitest unit & integration tests
npm run typecheck # TypeScript check
npm run lint      # ESLint
```

---

## API limits and operational notes

- **Promotional CoinGecko access expires December 31, 2026.** Setting `COINGECKO_PROMO_END=2027-01-01T00:00:00Z` (configured in `render.yaml`, optional and omitted from `.env.example`) triggers automatic keyless fallback after that date; onchain DEX pool coverage will fall back to keyless `/simple/price` limits.
- **Per-process rate limits & caches (Node 24, single process):**
  - Request guard (`src/lib/guard.ts`): max `3` concurrent requests, `60 req/min` total, and `16 req/min` per last forwarded IP (`shared` fallback).
  - Endpoint budgets: `8` analyses/min (`/api/analyze`), `24` CoinGecko calls/min + `500`/day in-memory cap (`60s` cooldown on `429`), `6` pool-panel lookups/min (`/api/pools`), `20` Jupiter quotes/min with `1.5s` spacing and `30s` cache (`/api/quote`).
  - Limits and caches reside in memory per Node process, reset on restart, and are not distributed.
- **Render Free cold start:** The live deployment (`https://exitlens-o66c.onrender.com/`) runs on Render's Free tier and sleeps after inactivity; allow ~1 minute for the first request.
- **Read-only:** No signing, transaction execution, database, or automated social posting.

---

## Security

- Strictly read-only: no signing, no transactions, no wallet connection.
- Strict 32-byte Base58 Ed25519 validation + `getAccountInfo` account-type verification; seed phrases, private keys, and byte arrays are rejected.
- CoinGecko and Jupiter requests run server-side only (`server-only`); no keys are committed or exposed to the client.

---

## Attribution

- Price & market data provided by [CoinGecko API](https://www.coingecko.com/en/api).
- On-chain DEX data provided by [GeckoTerminal](https://www.geckoterminal.com/).
- Indicative swap quotes: Jupiter Swap V2.
- Holdings: Solana JSON-RPC.

---

## Hackathon

Long Tail Hackathon — CoinGecko & Superteam, Analytics, Data & Media track.
Track prizes: 1st `$3,000 USDC` + 1-year CoinGecko API Lite plan; 2nd `$2,000 USDC` + same plan; 3rd `$1,250 USDC` + same plan (the API plan is a prize benefit, not cash).
