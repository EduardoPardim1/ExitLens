"use client";
import {useState,useEffect,useRef} from "react";
import { DataAttribution } from "@/components/brand/DataAttribution";
import type {Pools} from "@/lib/coingecko/client";
import type {HoldingExitAnalysis} from "@/lib/analytics/exit-model";
import {units,USDC,type Quote} from "@/lib/quote";
import {formatUsd,formatPct} from "@/lib/utils";

const sizes=[10,25,50,100];
const control="rounded-lg border border-slate-700 px-3 py-2 text-emerald-300 disabled:opacity-50";
export function PositionTools({h,spot,busy,lock,select}:{h:HoldingExitAnalysis;spot:number|null;busy:boolean;lock:(b:boolean)=>void;select:(n:number,q:Quote|null)=>void}){
 const [points,setPoints]=useState<Record<number,Quote|string>>({});
 const [pools,setPools]=useState<Pools|string|null>(null);
 const active=useRef(true);
 useEffect(()=>{active.current=true;return ()=>{active.current=false}},[]);
 async function curve(){
   lock(true); setPoints({});
   try {
     for(const n of sizes){
       const amount=units(h.rawAmount!,n);
       const put=(q:Quote|string)=>setPoints(old=>({...old,[n]:q}));
       if(amount==="0"){put("Below one unit");continue;}
       if(h.mint!==USDC) await new Promise(resolve=>setTimeout(resolve,1600));
       if(!active.current) break;
       try {
         const res=await fetch("/api/quote?"+new URLSearchParams({mint:h.mint,amount}),{cache:"no-store",signal:AbortSignal.timeout(12000)});
         const d=await res.json();
         put(res.ok?d:d.error);
         if(res.ok) select(n,d);
         if(res.status===429) break;
       } catch {put("Unavailable");break;}
     }
   } finally {lock(false);}
 }
 async function lookup(){
   setPools("Loading…");
   try {
     const res=await fetch("/api/pools?mint="+h.mint,{cache:"no-store",signal:AbortSignal.timeout(12000)});
     const d=await res.json();
     setPools(res.ok?d:d.error);
   }catch{setPools("Pool data unavailable");}
 }
 const rows=sizes.map(n=>{
   const point=points[n];
   const q=typeof point==="object"?point:null;
   const raw=units(h.rawAmount!,n);
   const nominal=h.priceUsd && raw!=="0"?Number(raw)/10**h.decimals*h.priceUsd:null;
   const usd=q && spot?Number(q.out)/1e6*spot:null;
   return {n,q,nominal,usd,message:typeof point==="string"?point:"Not quoted"};
 });
 const max=Math.max(...rows.flatMap(x=>[x.nominal??0,x.usd??0]))||1;
 return <div className="space-y-4 border-t border-slate-800 pt-4">
   <div className="flex items-center justify-between gap-2"><strong>Exit Curve</strong><button className={control} disabled={busy} onClick={curve}>Compare sizes</button></div>
   <p className="text-xs">Independent snapshots · gray nominal / green indicative USD · select a point for details. {h.mint===USDC?"Reference only, no swap.":"Up to four requests."}</p>
   {Object.keys(points).length>0 && rows.map(({n,q,nominal,usd,message})=>
     <button key={n} disabled={busy||!q} onClick={()=>select(n,q)} className="block w-full rounded-lg bg-slate-900 p-3 text-left text-sm tabular-nums hover:bg-slate-800">
       <strong>{n}%</strong> · {formatUsd(nominal)} → {formatUsd(usd)} · Impact {formatPct(q?.impact,4)} · Gap {formatUsd(nominal!==null&&usd!==null?nominal-usd:null)}
       <span className="block text-slate-400">{q?q.out.padStart(7,"0").replace(/(......)$/,".$1")+" USDC · "+q.time:message}</span>
       {[nominal,usd].map((v,i)=>v!==null&&<span key={i} className={"mt-1 block h-1.5 rounded "+(i?"bg-emerald-400":"bg-slate-500")} style={{width:100*v/max+"%"}}/>)}
     </button>)}
   <div className="flex items-center justify-between"><strong>DEX Intelligence</strong><button className={control} disabled={pools==="Loading…"} onClick={lookup}>Load pools</button></div>
   <p className="text-xs">CoinGecko ranking, including pairs outside the stress model. Reserves cannot establish active depth or guarantee execution.</p>
   <DataAttribution compact className="pt-1" />
   {typeof pools==="string"?pools:pools&&<div className="space-y-2 text-xs">
     {pools.time} · {pools.rows.length} pools
     {pools.rows.map(p=><div key={p.address} className="rounded-lg bg-slate-900 p-3">
       {p.flag ? <p className="mb-2 text-amber-300">Reserve anomaly · highly asymmetric vaults observed Dec 4. Excluded from stress depth. Symbol does not establish XMR backing.</p> : (p.reserve ?? 0) >= 1e9 && <p className="mb-2 text-amber-300">Large reported TVL (≥ $1B) · verify token mints and vault balances. Size alone does not establish an anomaly or backing.</p>}
       <strong>{p.dex??"—"} · {p.pair??"—"}</strong> · Reported TVL {formatUsd(p.reserve)} · 24h volume {formatUsd(p.volume)}
       <details className="my-2 break-all"><summary>Token mints</summary>Base {p.base??"—"}<br/>Quote {p.quote??"—"}</details>
       <a className="block break-all text-emerald-400" target="_blank" rel="noreferrer" href={"https://www.geckoterminal.com/solana/pools/"+p.address}>{p.address} ↗</a>
     </div>)}
   </div>}
 </div>
}
