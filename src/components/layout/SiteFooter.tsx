import Link from "next/link";
import { ExternalLink, Lock } from "lucide-react";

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
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-emerald-300 transition-colors"
          >
            <span>Powered by CoinGecko API</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://www.geckoterminal.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-emerald-300 transition-colors"
          >
            <span>On-chain DEX data via GeckoTerminal</span>
            <ExternalLink className="h-3 w-3" />
          </a>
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
