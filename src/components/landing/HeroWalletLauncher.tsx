"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, AlertTriangle, FlaskConical, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { validateSolanaAddress } from "@/lib/solana/validation";
import { LIVE_WALLET_PRESETS } from "@/lib/demo/portfolios";

export function HeroWalletLauncher() {
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [securityWarning, setSecurityWarning] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const check = validateSolanaAddress(address);
    if (!check.valid) {
      setError(check.error ?? "Invalid Solana public address.");
      setSecurityWarning(check.securityWarning ?? null);
      return;
    }
    setError(null);
    setSecurityWarning(null);
    router.push(`/dashboard?address=${encodeURIComponent(check.normalized)}`);
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Input
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                if (error) setError(null);
                if (securityWarning) setSecurityWarning(null);
              }}
              placeholder="Paste public Solana wallet address (e.g. vines...KPTg)"
              aria-label="Solana public wallet address"
              className="h-11 bg-[#0D131E] border-slate-700/80 text-sm pr-3"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <Button type="submit" size="lg" className="h-11 shrink-0 px-6">
            <span>Analyze Exit Value</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
            <div>
              <p className="font-medium">{error}</p>
              {securityWarning ? (
                <p className="mt-0.5 text-rose-300/90">{securityWarning}</p>
              ) : null}
            </div>
          </div>
        ) : null}
      </form>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 font-medium mr-1">Quick launch:</span>
        <button
          type="button"
          onClick={() => router.push("/dashboard?demo=long-tail-treasury")}
          className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer"
        >
          <FlaskConical className="h-3.5 w-3.5" />
          Simulated: Long-Tail Treasury
        </button>
        <button
          type="button"
          onClick={() =>
            router.push(
              `/dashboard?address=${encodeURIComponent(LIVE_WALLET_PRESETS[0].address)}`
            )
          }
          className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 transition-colors cursor-pointer"
        >
          <Radio className="h-3.5 w-3.5" />
          Live RPC: Public Wallet
        </button>
      </div>
    </div>
  );
}
