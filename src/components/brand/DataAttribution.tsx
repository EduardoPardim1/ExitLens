import Image from "next/image";
import { cn } from "@/lib/utils";

interface DataAttributionProps {
  className?: string;
  compact?: boolean;
}

export function DataAttribution({ className, compact = false }: DataAttributionProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400",
        className
      )}
    >
      <a
        href="https://www.coingecko.com/en/api?utm_source=exitlens&utm_medium=referral"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 hover:text-emerald-300 transition-colors"
      >
        <span>{compact ? "Price data by" : "Price data provided by"}</span>
        <Image
          src="/brand/coingecko-api-dark.svg"
          alt="CoinGecko API"
          width={88}
          height={16}
          className="h-4 w-auto"
          unoptimized
        />
      </a>
      <a
        href="https://www.geckoterminal.com/?utm_source=exitlens&utm_medium=referral"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 hover:text-emerald-300 transition-colors"
      >
        <span>{compact ? "On-chain data by" : "On-chain data provided by"}</span>
        <Image
          src="/brand/geckoterminal-dark.svg"
          alt="GeckoTerminal"
          width={84}
          height={16}
          className="h-4 w-auto"
          unoptimized
        />
      </a>
    </div>
  );
}
