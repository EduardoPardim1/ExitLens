import Link from "next/link";
import { Lock } from "lucide-react";
import { DataAttribution } from "@/components/brand/DataAttribution";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[#1C2433] bg-[#07090E]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <Lock className="h-3.5 w-3.5 text-emerald-400" />
            <span>ExitLens — Read-Only Solana Liquidity & Exit Risk Analytics</span>
          </div>
          <p className="max-w-2xl text-xs text-slate-500 leading-relaxed">
            Analytical estimates only — not financial advice. Total pool liquidity is never
            guaranteed exit capacity. Never enter seed phrases, private keys, or wallet
            signatures.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
          <DataAttribution />
          <Link
            href="/methodology"
            className="hover:text-slate-200 transition-colors"
          >
            Methodology
          </Link>
        </div>
      </div>
    </footer>
  );
}
