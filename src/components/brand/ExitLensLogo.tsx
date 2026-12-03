import Link from "next/link";
import { cn } from "@/lib/utils";

interface ExitLensLogoProps {
  className?: string;
  showTagline?: boolean;
  href?: string;
}

export function ExitLensLogo({
  className,
  showTagline = false,
  href = "/",
}: ExitLensLogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-3 select-none", className)}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="14" fill="#0D131F" />
        <rect x="1.5" y="1.5" width="61" height="61" rx="12.5" stroke="#1E293B" strokeWidth="2" />
        <circle
          cx="32"
          cy="32"
          r="20"
          stroke="#475569"
          strokeWidth="2.5"
          strokeDasharray="6 4"
        />
        <circle cx="32" cy="32" r="13" stroke="#10B981" strokeWidth="3" />
        <path d="M22 40L42 20" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="32" cy="32" r="4" fill="#10B981" />
      </svg>
      <span className="flex flex-col">
        <span className="text-base font-semibold tracking-tight text-slate-100 leading-none">
          Exit<span className="text-emerald-400">Lens</span>
        </span>
        {showTagline ? (
          <span className="mt-1 hidden sm:block text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 leading-none">
            Solana Liquidity Terminal
          </span>
        ) : null}
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 rounded-lg">
      {content}
    </Link>
  );
}
