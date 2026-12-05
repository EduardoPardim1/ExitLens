"use client";
import {formatCoverage} from "@/lib/utils";
import {ExitSimulator} from "./ExitSimulator";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  Check,
  Copy,
  Database,
  ExternalLink,
  FlaskConical,
  Info,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import {
  MARKET_SCENARIOS,
  type MarketScenarioId,
  type PortfolioExitReport,
} from "@/lib/analytics/exit-model";
import { LIVE_WALLET_PRESETS } from "@/lib/demo/portfolios";
import { validateSolanaAddress } from "@/lib/solana/validation";
import {
  cn,
  formatPct,
  formatTokenAmount,
  formatUsd,
  shortenAddress,
} from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScenarioChart } from "@/components/dashboard/ScenarioChart";
import { ConcentrationChart } from "@/components/dashboard/ConcentrationChart";

type FetchState =
  | { key: string; status: "error"; message: string; securityWarning?: string }
  | { key: string; status: "success"; report: PortfolioExitReport };

export function DashboardTerminal() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlAddress = searchParams.get("address") ?? "";
  const urlDemo = searchParams.get("demo") ?? "";
  const urlScenarioRaw = searchParams.get("scenario");
  const initialScenario: MarketScenarioId =
    urlScenarioRaw && Object.hasOwn(MARKET_SCENARIOS,urlScenarioRaw)
      ? (urlScenarioRaw as MarketScenarioId)
      : "stressed";

  const [inputAddress, setInputAddress] = useState(urlAddress);
  const [scenario, setScenario] = useState<MarketScenarioId>(initialScenario);
  const [fetchResult, setFetchResult] = useState<FetchState | null>(null);
  const [validationError, setValidationError] = useState<{
    message: string;
    securityWarning?: string;
  } | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const activeQuery = useMemo(() => {
    const query = new URLSearchParams();
    query.set("scenario", scenario);
    if (urlAddress) {
      query.set("address", urlAddress);
    } else if (urlDemo) {
      query.set("demo", urlDemo);
    } else {
      query.set("demo", "long-tail-treasury");
    }
    return query.toString();
  }, [urlAddress, urlDemo, scenario]);

  const activeKey = `${activeQuery}#${refreshNonce}`;

  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/analyze?${activeQuery}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (res) => {
        const payload = await res.json();
        if (controller.signal.aborted) return;

        if (!res.ok) {
          setFetchResult({
            key: activeKey,
            status: "error",
            message: payload.error || `Request failed with status ${res.status}`,
            securityWarning: payload.securityWarning,
          });
          return;
        }

        setFetchResult({
          key: activeKey,
          status: "success",
          report: payload as PortfolioExitReport,
        });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setFetchResult({
          key: activeKey,
          status: "error",
          message:
            err instanceof Error
              ? err.message
              : "Network error while contacting ExitLens analysis API.",
        });
      });

    return () => controller.abort();
  }, [activeQuery, activeKey]);

  const isLoading = !validationError && fetchResult?.key !== activeKey;
  const activeError =
    validationError ??
    (fetchResult?.key === activeKey && fetchResult.status === "error"
      ? { message: fetchResult.message, securityWarning: fetchResult.securityWarning }
      : null);
  const report =
    !validationError && fetchResult?.key === activeKey && fetchResult.status === "success"
      ? fetchResult.report
      : null;

  const handleAnalyzeSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validation = validateSolanaAddress(inputAddress);
    if (!validation.valid) {
      setValidationError({
        message: validation.error ?? "Invalid Solana public address.",
        securityWarning: validation.securityWarning,
      });
      return;
    }

    setValidationError(null);
    setInputAddress(validation.normalized);
    const params = new URLSearchParams();
    params.set("address", validation.normalized);
    params.set("scenario", scenario);
    router.push(`/dashboard?${params.toString()}`);
  };

  const handleSelectDemo = (demoId: string) => {
    setValidationError(null);
    setInputAddress("");
    const params = new URLSearchParams();
    params.set("demo", demoId);
    params.set("scenario", scenario);
    router.push(`/dashboard?${params.toString()}`);
  };

  const handleSelectLivePreset = (addr: string) => {
    setValidationError(null);
    setInputAddress(addr);
    const params = new URLSearchParams();
    params.set("address", addr);
    params.set("scenario", scenario);
    router.push(`/dashboard?${params.toString()}`);
  };

  const handleScenarioChange = (nextScenario: MarketScenarioId) => {
    setValidationError(null);
    setScenario(nextScenario);
  };

  const shareSummaryText = useMemo(() => {
    if (!report) return "";
    const tag = report.isSimulated
      ? `[SIMULATED DEMO: ${report.simulationLabel}]`
      : `[LIVE ON-CHAIN: ${report.address}]`;
    return [
      `ExitLens Liquidity Report ${tag}`,
      ...report.warnings,
      `Scenario: ${report.scenario.label}`,
      `Priced Subtotal: ${formatUsd(report.totalNominalUsd)}`,
      `Estimated Exit Value: ${formatUsd(report.totalEstimatedExitUsd)} (${formatPct(report.overallRecoveryRatio)} recovery)`,
      `Estimated Liquidity Haircut: -${formatUsd(report.totalHaircutUsd)}`,
      `Exit Grade: ${report.exitGrade ?? "—"} (${report.riskLevel ?? "Unknown"} Risk) | Top-1 Concentration: ${report.top1SharePct?.toFixed(1) ?? "—"}% | Illiquid Exposure: ${report.illiquidExposurePct?.toFixed(1) ?? "—"}%`,
      `Sources: Solana RPC (${report.rpcHost}) + CoinGecko (${report.coingeckoTier}) at ${report.fetchedAt}`,
    ].join("\n");
  }, [report]);

  const handleCopySummary = async () => {
    if (!shareSummaryText) return;
    try {
      await navigator.clipboard.writeText(shareSummaryText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  const partial = report?.scenarioComparison.find(x=>x.id===report.scenario.id);
  const gradeStyle = (grade: PortfolioExitReport["exitGrade"]) => {
    if (!grade) return "text-slate-400 border-slate-700";
    if (grade === "A" || grade === "B") return "text-emerald-400 border-emerald-500/40 bg-emerald-500/10";
    if (grade === "C") return "text-amber-300 border-amber-500/40 bg-amber-500/10";
    return "text-rose-400 border-rose-500/40 bg-rose-500/10";
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Top Wallet Input & Scenario Control Bar */}
      <Card className="border-[#1C2433] bg-[#0B1019]">
        <CardContent className="p-4 sm:p-5 space-y-4">
          <form
            onSubmit={handleAnalyzeSubmit}
            className="flex flex-col lg:flex-row gap-3 lg:items-center"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <Input
                value={inputAddress}
                onChange={(e) => setInputAddress(e.target.value)}
                placeholder="Enter Solana public wallet address (Base58, 32–44 chars)..."
                aria-label="Solana public wallet address"
                className="pl-10 h-11 bg-[#080B11] border-slate-800"
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" size="lg" className="h-11 flex-1 sm:flex-none">
                <Activity className="h-4 w-4" />
                Inspect Wallet
              </Button>
              {report ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  className="h-11"
                  onClick={() => setRefreshNonce((n) => n + 1)}
                  aria-label="Refresh analysis"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span className="hidden sm:inline">Refresh</span>
                </Button>
              ) : null}
            </div>
          </form>

          {/* Presets & Scenario Switcher */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-2 border-t border-slate-800/70">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mr-1">
                Presets:
              </span>
              <button
                type="button"
                onClick={() => handleSelectDemo("long-tail-treasury")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  !urlAddress && (urlDemo === "long-tail-treasury" || !urlDemo)
                    ? "border-amber-500/50 bg-amber-500/15 text-amber-200"
                    : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200"
                )}
              >
                <FlaskConical className="h-3 w-3 text-amber-400" />
                Sim: Long-Tail Treasury
              </button>
              <button
                type="button"
                onClick={() => handleSelectDemo("balanced-defi")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  !urlAddress && urlDemo === "balanced-defi"
                    ? "border-amber-500/50 bg-amber-500/15 text-amber-200"
                    : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200"
                )}
              >
                <FlaskConical className="h-3 w-3 text-amber-400" />
                Sim: Liquid Institutional
              </button>
              {LIVE_WALLET_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectLivePreset(preset.address)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                    urlAddress === preset.address
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
                      : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200"
                  )}
                >
                  <Radio className="h-3 w-3 text-emerald-400" />
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mr-1">
                Regime:
              </span>
              {(["normal", "stressed", "crisis"] as MarketScenarioId[]).map((id) => {
                const cfg = MARKET_SCENARIOS[id];
                const active = scenario === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleScenarioChange(id)}
                    className={cn(
                      "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                      active
                        ? id === "crisis"
                          ? "border-rose-500/50 bg-rose-500/15 text-rose-200"
                          : id === "stressed"
                            ? "border-amber-500/50 bg-amber-500/15 text-amber-200"
                            : "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
                        : "border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200"
                    )}
                  >
                    {cfg.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* LOADING STATE */}
      {isLoading ? (
        <div className="space-y-6" aria-busy="true" aria-live="polite">
          <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-[#0E131D] px-4 py-3 text-xs text-slate-300">
            <RefreshCw className="h-4 w-4 animate-spin text-emerald-400" />
            <span>
              Querying Solana RPC balances (SOL + SPL + Token-2022) and CoinGecko market depth...
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-32 rounded-xl border border-[#1C2433] bg-[#0E131D] p-5 animate-pulse"
              >
                <div className="h-3 w-24 rounded bg-slate-800" />
                <div className="mt-4 h-7 w-36 rounded bg-slate-800" />
                <div className="mt-3 h-3 w-28 rounded bg-slate-800/70" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="h-80 rounded-xl border border-[#1C2433] bg-[#0E131D] animate-pulse" />
            <div className="h-80 rounded-xl border border-[#1C2433] bg-[#0E131D] animate-pulse" />
          </div>
        </div>
      ) : null}

      {/* ERROR STATE */}
      {activeError ? (
        <Card className="border-rose-500/35 bg-rose-950/15">
          <CardContent className="p-6 flex flex-col sm:flex-row sm:items-start gap-4">
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-rose-400 shrink-0 w-fit">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="space-y-2 flex-1">
              <h2 className="text-base font-semibold text-rose-200">
                Unable to Inspect Wallet
              </h2>
              <p className="text-sm text-rose-200/90">{activeError.message}</p>
              {activeError.securityWarning ? (
                <p className="rounded-lg border border-rose-500/30 bg-rose-950/40 px-3 py-2 text-xs text-rose-100 font-medium">
                  Security Guard: {activeError.securityWarning}
                </p>
              ) : null}
              <div className="pt-2 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleSelectDemo("long-tail-treasury")}
                >
                  <FlaskConical className="h-3.5 w-3.5 text-amber-400" />
                  Load Simulated Long-Tail Treasury
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleSelectLivePreset(LIVE_WALLET_PRESETS[0].address)}
                >
                  Try Verified Live Wallet
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* SUCCESS STATE */}
      {report ? (
        <>
          {/* Provenance & Transparency Banner */}
          <div
            className={cn(
              "rounded-xl border px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs",
              report.isSimulated
                ? "border-amber-500/35 bg-amber-500/10 text-amber-100"
                : "border-emerald-500/25 bg-emerald-500/5 text-slate-200"
            )}
          >
            <div className="flex items-start sm:items-center gap-2.5">
              {report.isSimulated ? (
                <FlaskConical className="h-4 w-4 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
              ) : (
                <Database className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
              )}
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">
                    {report.isSimulated
                      ? `SIMULATED PORTFOLIO: ${report.simulationLabel}`
                      : `LIVE ON-CHAIN WALLET: ${shortenAddress(report.address, 6)}`}
                  </span>
                  <Badge variant={report.isSimulated ? "amber" : "emerald"}>
                    {report.isSimulated ? "Synthetic Demo Data" : "Solana Mainnet RPC"}
                  </Badge>
                  {!report.isSimulated ? (
                    <Badge variant={report.coingeckoKeyConfigured ? "sky" : "neutral"}>
                      CoinGecko: {report.coingeckoTier}
                    </Badge>
                  ) : null}
                </div>
                <p className="text-[11px] text-slate-400">
                  {report.isSimulated
                    ? "Balances, prices, and pool reserves below are synthetic values for demonstration. Real wallets query Solana RPC + CoinGecko."
                    : `RPC: ${report.rpcHost}${report.slot ? ` · Slot ${report.slot.toLocaleString("en-US")}` : ""} · Updated ${new Date(report.fetchedAt).toLocaleString("en-US", { timeZoneName: "short" })}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleCopySummary}
              >
                {copiedSummary ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied Brief
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Risk Brief
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Diagnostic / Missing Key / Rate-limit Notices */}
          {report.warnings.length > 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#0E131D] px-4 py-3 space-y-1.5">
              {report.warnings.map((warning, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                  <Info className="h-3.5 w-3.5 text-sky-400 shrink-0 mt-0.5" />
                  <span>{warning}</span>
                </div>
              ))}
            </div>
          ) : null}

          {/* EMPTY / ZERO HOLDINGS STATE */}
          {report.holdings.length === 0 ? (
            <Card className="border-slate-800 bg-[#0E131D]">
              <CardContent className="py-14 px-6 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-slate-800 bg-[#131A26] text-slate-400">
                  <Wallet className="h-5 w-5" />
                </div>
                <h2 className="text-base font-semibold text-slate-100">
                  No Active SOL or Token Balances Found
                </h2>
                <p className="mx-auto max-w-md text-xs text-slate-400 leading-relaxed">
                  Solana address{" "}
                  <span className="font-mono text-slate-200">{report.address}</span> is valid
                  on-chain, but currently holds 0 SOL and 0 non-zero SPL / Token-2022 accounts.
                </p>
                <div className="pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleSelectDemo("long-tail-treasury")}
                  >
                    Inspect Simulated Long-Tail Treasury Instead
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <ExitSimulator key={report.address+report.fetchedAt} report={report} />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card>
                  <CardHeader className="pb-1">
                    <div className="flex items-center justify-between">
                      <CardDescription className="uppercase font-mono text-[11px] tracking-wider">
                        Priced Subtotal
                      </CardDescription>
                      <Badge variant="neutral">Spot × Balance</Badge>
                    </div>
                    <CardTitle className="text-2xl sm:text-3xl font-mono tabular-nums text-slate-100 pt-1">
                      {formatUsd(report.totalNominalUsd)}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-slate-400">
                      {report.pricedTokenCount} priced assets
                      {report.unpricedTokenCount > 0
                        ? ` · ${report.unpricedTokenCount} unpriced`
                        : ""}
                    </p>
                  </CardContent>
                </Card>

                <Card className="border-emerald-500/25">
                  <CardHeader className="pb-1">
                    <div className="flex items-center justify-between">
                      <CardDescription className="uppercase font-mono text-[11px] tracking-wider">
                        Modeled Subtotal
                      </CardDescription>
                      <Badge variant="emerald">Model Estimate</Badge>
                    </div>
                    <CardTitle className="text-2xl sm:text-3xl font-mono tabular-nums text-emerald-400 pt-1">
                      {formatUsd(partial?.estimatedExitUsd)}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-slate-400">
                      <span className="text-emerald-300 font-mono">
                        {formatPct(partial?.recoveryRatio)}
                      </span>{" "}
                      modeled recovery in {report.scenario.shortLabel} regime
                    </p>
                  </CardContent>
                </Card>

                <Card className={(partial?.haircutUsd ?? 0) > 0 ? "border-rose-500/25" : undefined}>
                  <CardHeader className="pb-1">
                    <div className="flex items-center justify-between">
                      <CardDescription className="uppercase font-mono text-[11px] tracking-wider">
                        Subset Gap
                      </CardDescription>
                      <Badge variant={(partial?.recoveryRatio ?? 1) < 0.75 ? "rose" : "amber"}>
                        Est. Haircut
                      </Badge>
                    </div>
                    <CardTitle className="text-2xl sm:text-3xl font-mono tabular-nums text-rose-400 pt-1">
                      -{formatUsd(partial?.haircutUsd)}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-slate-400">
                      <span className="text-rose-300 font-mono">
                        {formatPct(partial?.recoveryRatio == null ? null : 1 - partial?.recoveryRatio)}
                      </span>{" "}
                      slippage & depth-stress discount
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-1">
                    <div className="flex items-center justify-between">
                      <CardDescription className="uppercase font-mono text-[11px] tracking-wider">
                        Exitability & Risk
                      </CardDescription>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-mono font-bold",
                          gradeStyle(report.exitGrade)
                        )}
                      >
                        Grade {report.exitGrade ?? "—"}
                      </span>
                    </div>
                    <CardTitle className="text-2xl sm:text-3xl font-semibold text-slate-100 pt-1">
                      {report.riskLevel ?? "Unknown"} Risk
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-slate-400 font-mono tabular-nums">
                      Top-1: {report.top1SharePct?.toFixed(1) ?? "—"}% · Illiquid:{" "}
                      {report.illiquidExposurePct?.toFixed(1) ?? "—"}%
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <CardTitle>Modeled subset · {formatCoverage(partial?.nominalUsd,report.totalNominalUsd)} of known nominal</CardTitle>
                        <CardDescription>
                          Compares paper value against estimated liquidation value under Normal,
                          Stressed (-45% depth), and Crisis (-75% depth) conditions.
                        </CardDescription>
                      </div>
                      <Badge variant="sky">Model Estimate</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {partial?.estimatedExitUsd === null ? "Insufficient reserve or price data" : <ScenarioChart data={report.scenarioComparison} />}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <CardTitle>Modeled Asset Exit vs. Liquidity Haircut</CardTitle>
                        <CardDescription>
                          Green/Amber/Red bar shows estimated exitable USD; shaded red tail shows
                          estimated slippage & shock lost on immediate exit.
                        </CardDescription>
                      </div>
                      <Badge variant="neutral">
                        HHI {report.concentrationScore ?? "—"}/100
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ConcentrationChart holdings={report.holdings} />
                  </CardContent>
                </Card>
              </div>

              {/* Holdings Liquidity Table */}
              <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <CardTitle>Position-Level Liquidity & Slippage Breakdown</CardTitle>
                    <CardDescription>
                      Pool reserve is displayed strictly as a reference depth input — never as
                      guaranteed exit value. Unpriced tokens are separated transparently.
                    </CardDescription>
                  </div>
                  <Link
                    href="/methodology"
                    className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 shrink-0"
                  >
                    <span>Verify Slippage Formula</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-y border-[#1C2433] bg-[#0B1019] text-[11px] font-mono uppercase tracking-wider text-slate-400">
                          <th className="py-3 pl-5 pr-3">Asset</th>
                          <th className="py-3 px-3 text-right">Balance</th>
                          <th className="py-3 px-3 text-right">Spot Price</th>
                          <th className="py-3 px-3 text-right">Nominal USD</th>
                          <th className="py-3 px-3 text-right">Ref. Depth / Vol</th>
                          <th className="py-3 px-3 text-right">Est. Slippage</th>
                          <th className="py-3 px-3 text-right">Est. Exit USD</th>
                          <th className="py-3 pl-3 pr-5 text-right">Risk Tier</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1C2433]/80">
                        {report.holdings.map((h) => (
                          <tr
                            key={h.mint}
                            className="hover:bg-slate-900/40 transition-colors"
                          >
                            <td className="py-3.5 pl-5 pr-3">
                              <div className="flex flex-col">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-slate-100">
                                    {h.symbol}
                                  </span>
                                  <span className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-mono text-slate-400">
                                    {h.program === "native"
                                      ? "SOL"
                                      : h.program === "token-2022"
                                        ? "T-2022"
                                        : "SPL"}
                                  </span>
                                </div>
                                <span className="text-[11px] text-slate-500 truncate max-w-[180px]">
                                  {h.name}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-200">
                              {formatTokenAmount(h.amount)}
                            </td>
                            <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-300">
                              {h.priceUsd !== null ? formatUsd(h.priceUsd) : "Unpriced"}
                            </td>
                            <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-100 font-medium">
                              {h.nominalUsd !== null ? (
                                <div>
                                  <div>{formatUsd(h.nominalUsd)}</div>
                                  {h.portfolioWeightPct !== null ? (
                                    <div className="text-[10px] text-slate-500">
                                      {h.portfolioWeightPct.toFixed(1)}% weight
                                    </div>
                                  ) : null}
                                </div>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-300">
                              {h.poolReserveUsd !== null ? (
                                <div>
                                  <div>{formatUsd(h.poolReserveUsd, true)}</div>
                                  <div className="text-[10px] text-slate-500">
                                    {h.topPoolDex
                                      ? `TVL · ${h.topPoolDex} · ${h.topPoolName ?? "—"}`
                                      : "Pool TVL"}
                                  </div>
                                </div>
                              ) : h.volume24hUsd !== null ? (
                                <div>
                                  <div>{formatUsd(h.volume24hUsd, true)}</div>
                                  <div className="text-[10px] text-slate-500">24h volume only</div>
                                </div>
                              ) : (
                                <span className="text-slate-500">No depth data</span>
                              )}
                            </td>
                            <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                              {h.estimatedSlippagePct !== null ? (
                                <span
                                  className={cn(
                                    h.estimatedSlippagePct >= 0.2
                                      ? "text-rose-400"
                                      : h.estimatedSlippagePct >= 0.05
                                        ? "text-amber-300"
                                        : "text-emerald-400"
                                  )}
                                >
                                  {formatPct(h.estimatedSlippagePct)}
                                </span>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold">
                              {h.estimatedExitUsd !== null ? (
                                <span className="text-emerald-400">
                                  {formatUsd(h.estimatedExitUsd)}
                                </span>
                              ) : (
                                <span className="text-slate-500">N/A</span>
                              )}
                            </td>
                            <td className="py-3.5 pl-3 pr-5 text-right">
                              {h.riskTier === "liquid" ? (
                                <Badge variant="emerald">Liquid</Badge>
                              ) : h.riskTier === "moderate" ? (
                                <Badge variant="amber">Moderate</Badge>
                              ) : h.riskTier === "illiquid" ? (
                                <Badge variant="rose">Illiquid</Badge>
                              ) : (
                                <Badge variant="neutral">{h.riskTier === "unknown" ? "No depth" : "Unpriced"}</Badge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* Bottom Attribution & Disclaimer Box */}
              <div className="rounded-xl border border-[#1C2433] bg-[#0B1019] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong className="text-slate-200">Methodological Note:</strong>{" "}
                    Estimated exit values reflect an analytical AMM slippage model (
                    <span className="font-mono text-slate-300">
                      p / (depth + p)
                    </span>
                    ) under {report.scenario.label}. Real execution depends on aggregator routing
                    (Jupiter), order-book depth, and market volatility. Market & DEX data powered
                    by{" "}
                    <a
                      href="https://www.coingecko.com/en/api"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-400 hover:underline"
                    >
                      CoinGecko API
                    </a>{" "}
                    and{" "}
                    <a
                      href="https://www.geckoterminal.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-400 hover:underline"
                    >
                      GeckoTerminal
                    </a>
                    .
                  </p>
                </div>
                <Badge variant="neutral" className="shrink-0 self-start sm:self-center">
                  Non-Custodial · Read-Only
                </Badge>
              </div>
            </>
          )}
        </>
      ) : null}
    </div>
  );
}
