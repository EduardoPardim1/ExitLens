import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Database,
  FlaskConical,
  Layers,
  Lock,
  ShieldAlert,
  TrendingDown,
} from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { HeroWalletLauncher } from "@/components/landing/HeroWalletLauncher";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#080B11] text-slate-100">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-[#1C2433] bg-terminal-grid">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-mono uppercase tracking-[0.14em] text-emerald-300">
                  <span>Solana Portfolio Exitability & Liquidity Research</span>
                </div>

                <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
                  Your portfolio is worth what you can{" "}
                  <span className="text-emerald-400">actually exit.</span>
                </h1>

                <p className="max-w-2xl text-base sm:text-lg text-slate-300 leading-relaxed">
                  Spot balances flatter illiquid long-tail holdings. ExitLens inspects real
                  Solana wallets via JSON-RPC and CoinGecko market depth to reveal the spread
                  between paper valuation and stressed liquidation value.
                </p>

                <div className="pt-2">
                  <HeroWalletLauncher />
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-emerald-400" />
                    Read-only public address lookup
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Database className="h-3.5 w-3.5 text-sky-400" />
                    Solana SPL & Token-2022 support
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    Powered by CoinGecko API
                  </span>
                </div>
              </div>

              {/* Right Column: Precision Analytical Preview Card */}
              <div className="lg:col-span-5">
                <Card className="border-slate-800/90 bg-[#0B1019]/95 shadow-2xl shadow-black/60">
                  <CardHeader className="border-b border-[#1C2433] pb-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                          Exit Gap Illustration
                        </p>
                        <CardTitle className="text-base mt-1">
                          Long-Tail DAO Treasury
                        </CardTitle>
                      </div>
                      <Badge variant="amber">
                        <FlaskConical className="h-3 w-3" />
                        Simulated Preview
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="p-5 space-y-5">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-lg border border-slate-800/80 bg-[#080B11] p-3.5">
                        <p className="text-[11px] font-mono uppercase text-slate-500">
                          Nominal Value
                        </p>
                        <p className="mt-1 text-xl font-mono font-semibold tabular-nums text-slate-100">
                          $483,360
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Spot price × balance
                        </p>
                      </div>
                      <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3.5">
                        <p className="text-[11px] font-mono uppercase text-emerald-400/90">
                          Stressed Exit
                        </p>
                        <p className="mt-1 text-xl font-mono font-semibold tabular-nums text-emerald-400">
                          $271,480
                        </p>
                        <p className="mt-0.5 text-[11px] text-rose-300 font-mono">
                          -43.8% liquidity haircut
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">
                          AEROX <span className="text-slate-600 font-mono">(Pool $195K)</span>
                        </span>
                        <span className="font-mono text-rose-400 tabular-nums">
                          -79% exit impact
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div className="h-full w-[21%] rounded-full bg-rose-500" />
                      </div>

                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-slate-400">
                          DRIFTNET <span className="text-slate-600 font-mono">(Pool $118K)</span>
                        </span>
                        <span className="font-mono text-rose-400 tabular-nums">
                          -76% exit impact
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div className="h-full w-[24%] rounded-full bg-amber-500" />
                      </div>

                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-slate-400">
                          SOL + USDC + JUP{" "}
                          <span className="text-slate-600 font-mono">(Deep pools)</span>
                        </span>
                        <span className="font-mono text-emerald-400 tabular-nums">
                          ~96% recoverable
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div className="h-full w-[96%] rounded-full bg-emerald-500" />
                      </div>
                    </div>

                    <Link
                      href="/dashboard?demo=long-tail-treasury"
                      className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700/80 bg-[#131A26] py-2.5 text-xs font-semibold text-slate-100 hover:bg-slate-800 transition-colors"
                    >
                      <span>Open Interactive Simulation in Terminal</span>
                      <ArrowRight className="h-3.5 w-3.5 text-emerald-400" />
                    </Link>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* Core Architecture Pillars */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-emerald-400">
              Analytical Pipeline
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Built for verifiable, transparent risk reporting
            </h2>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              Every metric separates confirmed on-chain balances from CoinGecko market quotes and
              conservative model estimates.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <Card className="bg-[#0B1019]">
              <CardHeader>
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
                  <Layers className="h-4 w-4" />
                </div>
                <CardTitle className="text-base">1. Live Solana State</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-400 leading-relaxed">
                Queries <span className="font-mono text-slate-300">getBalance</span> and{" "}
                <span className="font-mono text-slate-300">getTokenAccountsByOwner</span> across
                both legacy SPL Token and Token-2022 programs with strict 32-byte Base58 validation.
              </CardContent>
            </Card>

            <Card className="bg-[#0B1019]">
              <CardHeader>
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-sky-500/25 bg-sky-500/10 text-sky-400">
                  <BarChart3 className="h-4 w-4" />
                </div>
                <CardTitle className="text-base">2. CoinGecko & DEX Depth</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-400 leading-relaxed">
                Server-side CoinGecko integration enriches assets with spot USD price, 24h volume,
                and on-chain DEX reserve TVL (<span className="font-mono text-slate-300">total_reserve_in_usd</span>)
                with 60s caching.
              </CardContent>
            </Card>

            <Card className="bg-[#0B1019]">
              <CardHeader>
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/25 bg-amber-500/10 text-amber-400">
                  <TrendingDown className="h-4 w-4" />
                </div>
                <CardTitle className="text-base">3. Adverse Regime Stress</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-400 leading-relaxed">
                Applies constant-product AMM slippage to conservative quote-side depth across
                Normal, Stressed (-45% depth), and Crisis (-75% depth) market scenarios.
              </CardContent>
            </Card>
          </div>

          <div className="mt-10 rounded-xl border border-[#1C2433] bg-[#0B1019] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  Pool TVL is never presented as guaranteed exit value
                </h3>
                <p className="mt-1 text-xs text-slate-400 max-w-2xl leading-relaxed">
                  Unpriced long-tail tokens are explicitly marked as Unpriced rather than
                  fabricated. Review exact equations and endpoint rules in our documentation.
                </p>
              </div>
            </div>
            <Link
              href="/methodology"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#131A26] px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-800 transition-colors shrink-0 self-start md:self-center"
            >
              <span>Read Methodology</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
