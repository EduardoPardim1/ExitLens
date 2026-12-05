"use client";
import {formatCoverage} from "@/lib/utils";
import {PositionTools} from "./PositionTools";
import {ShareReport} from "./ShareReport";
import {useState} from "react";
import {Card,CardContent,CardHeader,CardTitle} from "@/components/ui/card";
import type {PortfolioExitReport} from "@/lib/analytics/exit-model";
import {units, USDC, type Quote} from "@/lib/quote";
import {formatPct,formatUsd} from "@/lib/utils";

export function ExitSimulator({report:r}:{report:PortfolioExitReport}) {
  const [index,setIndex]=useState(0);
  const [percent,setPercent]=useState(100);
  const [quote,setQuote]=useState<Quote|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const h=r.holdings[index];
  const raw=units(h.rawAmount ?? "0",percent);
  const nominal=h.priceUsd && raw!=="0" ? Number(raw)/10**h.decimals*h.priceUsd : null;
  const usd=quote && r.usdcPrice ? Number(quote.out)/1e6*r.usdcPrice : null;
  const identity=h.mint===USDC;
  const modeled=r.holdings.filter(x=>x.estimatedExitUsd!==null);
  const basis=modeled.reduce((n,x)=>n+x.nominalUsd!,0);
  const coverage=(v:number)=>formatCoverage(v,r.totalNominalUsd);
  function reset(){ setQuote(null); setError(""); }
  async function request(){
    reset(); setBusy(true);
    try {
      const response=await fetch("/api/quote?"+new URLSearchParams({mint:h.mint,amount:raw}),{cache:"no-store",signal:AbortSignal.timeout(12000)});
      const data=await response.json();
      if(response.ok) setQuote(data);
      else setError(data.error);
    } catch { setError("Quote unavailable or timed out."); }
    finally { setBusy(false); }
  }
  return <>
    <Card className="border-emerald-500/25">
      <CardHeader><CardTitle>Exit Simulator</CardTitle></CardHeader>
      <CardContent className="space-y-4 text-sm text-slate-300">
        {r.isSimulated ? <p>Exit Curve and DEX Intelligence require a real wallet. This preset is synthetic.</p> : <>
          <fieldset disabled={busy} className="flex flex-wrap gap-2">
            <select aria-label="Position" className="max-w-full rounded-lg bg-slate-900 p-2" value={index} onChange={e=>{reset();setIndex(Number(e.target.value));}}>
              {r.holdings.map((x,i)=><option key={x.mint} value={i}>{x.symbol} · {x.mint.slice(0,6)}…{x.mint.slice(-4)}</option>)}
            </select>
            {[10,25,50,100].map(n=><button key={n} aria-pressed={percent===n} className="rounded-lg border border-slate-700 px-3 py-2 aria-pressed:text-emerald-400 aria-pressed:border-emerald-500" onClick={()=>{reset();setPercent(n);}}>{n}%</button>)}
            <button disabled={raw==="0"} onClick={request} className="rounded-lg bg-emerald-400 px-4 py-2 text-slate-950 disabled:opacity-50">{busy?"Checking…":identity?"Check reference":"Get quote"}</button>
          </fieldset>
          <p className="break-all text-xs">{h.mint} · {raw} base units · {h.decimals} decimals</p>
          <p role="status" className="text-amber-300">{raw==="0"?"Below one base unit":error}</p>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Nominal Market Value",formatUsd(nominal)],
              [identity?"USDC reference · no swap":"Live Indicative Quote",quote?quote.out.padStart(7,"0").replace(/(......)$/,".$1")+" USDC · "+formatUsd(usd):"—"],
              ["Estimated Price Impact",formatPct(quote?.impact,4)],
              ["Liquidity Gap",usd!==null && nominal!==null?formatUsd(nominal-usd):"—"],
              ["Data Coverage",coverage(usd!==null && nominal!==null?nominal:0)+" of known nominal"],
              [identity?"Reference Timestamp":"Quote Timestamp",quote?.time ?? "—"],
              ["Data Sources",identity?"Solana RPC · CoinGecko":"Solana RPC · CoinGecko · Jupiter V2"],
            ].map(([label,value])=><div key={label}><dt className="text-xs text-slate-400">{label}</dt><dd className="mt-1 break-words font-mono">{value}</dd></div>)}
          </dl>
          <p className="text-xs">Selected slice only. Snapshot at receipt (cache up to 30s). USD uses CoinGecko USDC spot at analysis time. Gap = nominal minus indicative USD. Missing prices prevent comparison. Shared routes can change proceeds. No execution guarantee.</p>
          <PositionTools key={h.mint} h={h} spot={r.usdcPrice} busy={busy} lock={setBusy} select={(n,q)=>{reset();setPercent(n);setQuote(q)}} />
        </>}
      </CardContent>
    </Card>
    <ShareReport r={r} snapshot={quote ? [h.symbol+" · "+percent+"% · "+h.mint, (identity?"USDC reference":"Jupiter indicative")+" · "+quote.out.padStart(7,"0").replace(/(......)$/,".$1")+" USDC · "+formatUsd(usd)+" · "+quote.time,"Nominal "+formatUsd(nominal)+" · comparable coverage "+coverage(usd!==null&&nominal!==null?nominal:0)].join(" | ") : null}/>
    <div className="text-sm text-slate-300">
      <strong>Hypothetical stress model · {r.scenario.shortLabel}</strong>
      <p>Modeled subtotal {formatUsd(modeled.length?modeled.reduce((n,x)=>n+x.estimatedExitUsd!,0):null)} on {formatUsd(basis)} nominal · {coverage(basis)} of known value · {r.unpricedTokenCount} unpriced excluded. Independent scenarios only.</p>
    </div>
  </>;
}
