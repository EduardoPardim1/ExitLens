"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, Terminal, BookOpen } from "lucide-react";
import { ExitLensLogo } from "@/components/brand/ExitLensLogo";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();

  const navItems = [
    { href: "/", label: "Overview" },
    { href: "/dashboard", label: "Terminal", icon: Terminal },
    { href: "/methodology", label: "Methodology", icon: BookOpen },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#1C2433] bg-[#080B11]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        <ExitLensLogo showTagline />

        <nav className="flex items-center gap-0.5 sm:gap-2 shrink-0" aria-label="Main navigation">
          {navItems.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2 py-1.5 sm:px-3 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap",
                  active
                    ? "bg-[#131A26] text-emerald-300 border border-slate-800"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-900/70"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-mono text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Read-Only · No Private Keys
          </span>
        </div>
      </div>
    </header>
  );
}
