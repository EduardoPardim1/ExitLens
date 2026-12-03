import { Suspense } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { DashboardTerminal } from "@/components/dashboard/DashboardTerminal";

function DashboardFallback() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="h-28 rounded-xl border border-[#1C2433] bg-[#0E131D] animate-pulse" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-32 rounded-xl border border-[#1C2433] bg-[#0E131D] animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#080B11] text-slate-100">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<DashboardFallback />}>
          <DashboardTerminal />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
