import {guarded} from "@/lib/guard";
import "server-only";
import { budget, USDC, type Quote } from "@/lib/quote";
import bs58 from "bs58";

const allow = budget(20);
let next = 0;
const cache = new Map<string, Quote>();
const valid = (v: unknown): v is string => typeof v === "string" &&
  /^[1-9]\d{0,19}$/.test(v) && BigInt(v) <= BigInt("18446744073709551615");

async function handle(request: Request) {
  const p = new URL(request.url).searchParams;
  const mint = p.get("mint") ?? "";
  const amount = p.get("amount");
  const fail = (error: string, status = 502) => Response.json({error}, {status});
  if (!valid(amount) || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint) ||
      bs58.decode(mint).length !== 32) return fail("Invalid mint or amount",400);
  if (mint === USDC) return Response.json({out: amount, impact:null, time:new Date().toISOString()});
  const key = mint + ":" + amount;
  const hit = cache.get(key);
  if (hit && Date.now()-Date.parse(hit.time)<30000) return Response.json(hit);
  if (Date.now()<next || !allow()) return fail("Quote limit reached. Retry in one minute.",429);
  next = Date.now()+1500;
  try {
    const query = new URLSearchParams({inputMint:mint,outputMint:USDC,amount});
    const r = await fetch("https://api.jup.ag/swap/v2/order?"+query,{
      redirect:"error",cache:"no-store",signal:AbortSignal.timeout(9000),
    });
    if (r.status===429) next=Date.now()+60000;
    if (!r.ok) return fail("Jupiter HTTP "+r.status,r.status===429?429:502);
    const d = await r.json();
    if (d.inputMint!==mint || d.outputMint!==USDC || d.inAmount!==amount ||
        !valid(d.outAmount) || d.errorCode || d.transaction) return fail("No valid Jupiter quote");
    const quote = {out:d.outAmount,impact:Number.isFinite(d.priceImpact)?d.priceImpact/100:null,time:new Date().toISOString()};
    if(cache.size>=100) cache.clear();
    cache.set(key,quote);
    return Response.json(quote);
  } catch { return fail("Jupiter unavailable or timed out"); }
}
export const GET = guarded(handle);
