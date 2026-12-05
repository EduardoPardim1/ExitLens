import Link from "next/link";
import { ArrowLeft, BookOpen, Database, KeyRound, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function MethodologyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#080B11] text-slate-100">
      <SiteHeader />

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-emerald-300 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Terminal
          </Link>
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-emerald-400" />
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Methodology & Data Integrity
            </h1>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed max-w-3xl">
            ExitLens separates observed on-chain facts from analytical model estimates and
            explicitly labeled simulation datasets.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">1. On-Chain Solana RPC Layer</CardTitle>
                <Badge variant="emerald">Live Data</Badge>
              </div>
            </CardHeader>
            <CardContent className="text-xs text-slate-300 space-y-2.5 leading-relaxed">
              <p>
                ExitLens validates every address as an exact 32-byte Ed25519 Base58 public key and
                rejects private key arrays or seed phrases.
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-400">
                <li>
                  <span className="font-mono text-slate-200">getBalance</span>: Fetches native SOL
                  in lamports.
                </li>
                <li>
                  <span className="font-mono text-slate-200">getTokenAccountsByOwner</span>:
                  Queries both Legacy SPL (<span className="font-mono">Tokenkeg...</span>) and
                  Token-2022 (<span className="font-mono">TokenzQd...</span>) programs with{" "}
                  <span className="font-mono">jsonParsed</span> encoding.
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">2. CoinGecko Server-Side Layer</CardTitle>
                <Badge variant="sky">Spot & DEX Depth</Badge>
              </div>
            </CardHeader>
            <CardContent className="text-xs text-slate-300 space-y-2.5 leading-relaxed">
              <p>
                All CoinGecko API calls run strictly server-side with a 60-second TTL cache aligned
                with Demo tier refresh cadence.
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-400">
                <li>
                  <span className="font-mono text-slate-200">/simple/price</span>: Spot USD price
                  and 24h volume for native SOL and major mapped tokens.
                </li>
                <li>
                  <span className="font-mono text-slate-200">
                    /onchain/networks/solana/tokens/multi/&#123;addresses&#125;
                  </span>
                  : GeckoTerminal-powered pool reserve liquidity (
                  <span className="font-mono">reserve_in_usd</span>) when{" "}
                  <span className="font-mono">COINGECKO_API_KEY</span> is configured.
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                3. Hypothetical Exit Value & Slippage Equation
              </CardTitle>
              <Badge variant="amber">Model Estimate</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-xs text-slate-300 leading-relaxed">
            <p>
              Exit Simulator requests a single Jupiter V2 order without a taker.
              Fractions round down to integer units. SOL uses the wrapped mint and USDC
              stays unchanged in units with zero swap impact. Stress applies only hypothetical USD depreciation (0/0.5/1.5%). Four MONERO/SOL pools with observed asymmetric vaults are excluded from modeled depth. Quote USD uses CoinGecko USDC spot. Gap is nominal minus
              indicative USD and can be negative. Impact is Jupiter’s signed estimate.
              Coverage divides comparable selected nominal by all priced nominal.
              Quotes expire quickly, exclude wallet-specific constraints and are never summed.
              Shared routes can consume the same liquidity. Stress scenarios below are independent.
              Pool discovery checks one extra page for up to three registered assets.
              Total pool TVL is <strong className="text-slate-100">never</strong> treated as
              guaranteed exit value. We model the first listed pool with positive reserves paired with SOL, USDC or USDT by mint as a balanced constant-product AMM
              at spot, using wrapped SOL for SOL. Concentrated pools allocate liquidity across
              ticks or bins. TVL cannot reveal active depth or gaps, so outcomes can be higher,
              lower or impossible. Fees, routing and shared liquidity are excluded.
              Volume alone cannot support an estimate. Totals exclude unpriced assets.
              Registered stablecoins receive 10% of the scenario shock by assumption.
            </p>
            <div className="rounded-lg border border-slate-800 bg-[#080B11] p-4 font-mono text-xs space-y-1.5 text-slate-200">
              <div>effectiveDepth = (poolReserveUsd * 0.50) * scenario.liquidityDepthFactor</div>
              <div>estimatedSlippage = positionUsd / (effectiveDepth + positionUsd)</div>
              <div>
                estimatedExitUsd = positionUsd * (1 - estimatedSlippage) * (1 -
                effectiveShock)
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="rounded-lg border border-slate-800 bg-[#0B1019] p-3">
                <p className="font-semibold text-emerald-400">Normal Regime</p>
                <p className="mt-1 text-slate-400">100% depth factor · 0% panic shock</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0B1019] p-3">
                <p className="font-semibold text-amber-300">Stressed Regime</p>
                <p className="mt-1 text-slate-400">55% depth factor (-45% LP) · 5% shock</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0B1019] p-3">
                <p className="font-semibold text-rose-400">Crisis Regime</p>
                <p className="mt-1 text-slate-400">25% depth factor (-75% LP) · 15% shock</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-emerald-400" />
              <CardTitle className="text-base">
                4. Configuring CoinGecko & Solana RPC Locally
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-slate-300 leading-relaxed">
            <p>
              Copy <span className="font-mono text-slate-100">.env.example</span> to{" "}
              <span className="font-mono text-slate-100">.env.local</span> (protected by{" "}
              <span className="font-mono text-slate-100">.gitignore</span>). Without{" "}
              <span className="font-mono">COINGECKO_API_KEY</span>, ExitLens uses keyless{" "}
              <span className="font-mono">/simple/price</span> for core assets and flags missing
              on-chain reserve depth transparently.
            </p>
            <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-[#080B11] p-4 font-mono text-[11px] text-slate-300">
{`SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
COINGECKO_API_KEY=your_demo_or_pro_key_here
COINGECKO_API_TIER=demo`}
            </pre>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Keys remain server-side only
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-sky-400" />
                Demo tier: 100 calls/min via x-cg-demo-api-key
              </span>
            </div>
          </CardContent>
        </Card>
      </main>

      <SiteFooter />
    </div>
  );
}
