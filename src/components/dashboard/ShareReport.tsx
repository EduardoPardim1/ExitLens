"use client";
import {formatCoverage} from "@/lib/utils";
import {ExitLensLogo} from "@/components/brand/ExitLensLogo";
import {USDC} from "@/lib/quote";
import {useState} from "react";
import type {PortfolioExitReport} from "@/lib/analytics/exit-model";
import {formatUsd as usd,formatPct as pct,shortenAddress} from "@/lib/utils";

export function ShareReport({r,snapshot}:{r:PortfolioExitReport;snapshot:string|null}){
 const [message,setMessage]=useState("");
 const current=r.scenarioComparison.find(s=>s.id===r.scenario.id)!;
 const coverage=formatCoverage(current.nominalUsd,r.totalNominalUsd);
 const positions=r.holdings.filter(h=>h.mint!==USDC && h.estimatedSlippagePct!==null)
   .map(h=>({h,loss:h.nominalUsd!*h.estimatedSlippagePct!}))
   .sort((a,b)=>b.loss-a.loss).slice(0,5);
 const mode=r.isSimulated?"SIMULATED":"MAINNET";
 const summary=["ExitLens",mode,r.fetchedAt.slice(0,10),"Known "+usd(r.totalNominalUsd,true),
   coverage+" modeled",r.unpricedTokenCount+" unpriced",current.label+" subset "+usd(current.estimatedExitUsd,true),
   (r.riskLevel??"Unknown")+" risk","Hypothetical, no execution guarantee."].join(" · ");
 return <section id="executive" className="space-y-4 rounded-xl border border-slate-800 bg-[#10151F] p-5 text-sm text-slate-300">
   <div className="flex flex-wrap items-center justify-between gap-3">
     <h2 className="text-lg font-semibold text-emerald-400"><ExitLensLogo /> / Share Report · {mode}</h2>
     <div className="flex flex-wrap gap-4 text-emerald-300 print:hidden">
       <button onClick={()=>window.print()}>Print / Save PDF</button>
       <button onClick={async()=>{try{await navigator.clipboard.writeText(summary);setMessage("Copied")}catch{setMessage(summary)}}}>Copy for X</button>
       <span role="status">{message}</span>
     </div>
   </div>
   <p className="break-all font-mono text-xs">{r.address} · {r.fetchedAt} · {r.riskLevel??"Unknown"} Risk</p>
   <p>Known nominal <b>{usd(r.totalNominalUsd)}</b> · Modeled basis {usd(current.nominalUsd)} ({coverage} of known) · {r.unpricedTokenCount} unpriced · {r.holdings.filter(h=>h.riskTier==="unknown").length} priced without depth</p>
   <p className="break-words text-xs">{snapshot??"No indicative quote selected."}</p>
   <h3 className="font-semibold">Hypothetical exits · modeled subset only</h3>
   <div className="grid gap-2 sm:grid-cols-3 print:grid-cols-3">{r.scenarioComparison.map(s=>
     <div key={s.id} className="rounded-lg border border-slate-700 p-3">{s.label} · {usd(s.estimatedExitUsd)} · {pct(s.recoveryRatio)}</div>)}</div>
   <h3 className="font-semibold">Liquidity Map · {current.label}</h3>
   <p className="text-xs">Largest modeled impact losses before market shock. Bars scale to the largest USD loss. USDC and unmodeled holdings are excluded.</p>
   {!positions.length && <p>No eligible positions</p>}
   {positions.map(({h,loss})=><div key={h.mint} className="break-words text-xs">
     <strong title={h.mint}>{h.symbol} · {shortenAddress(h.mint)}</strong> · {usd(h.nominalUsd)} nominal · {pct(h.estimatedSlippagePct,3)} impact · {usd(loss)} loss
     <div className="mt-1 h-1.5 rounded bg-amber-400" style={{width:100*loss/(positions[0].loss||1)+"%"}}/>
   </div>)}
   <p className="text-xs">{r.isSimulated?"Synthetic preset":"Solana RPC · CoinGecko spot and pool reserves · Jupiter V2 for selected swaps only"}. <a href="/methodology" className="underline">Methodology</a> · Balanced pool impact P/(D+P), D = half TVL × 100/55/25%. Shocks 0/5/15%, one tenth for registered stables. Independent snapshots, never simultaneous guarantees.</p>
   <p className="break-words text-xs">{r.warnings.join(" ")}</p>
 </section>
}
