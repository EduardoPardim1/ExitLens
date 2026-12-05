import {expect,it,vi} from "vitest";
import {units,budget} from "./quote";
it("floors exact slices and bounds calls",()=>{
 expect(units("18446744073709551615",25)).toBe("4611686018427387903");
 expect(units("1",10)).toBe("0");
 const allow=budget(1);
 expect([allow(),allow()]).toEqual([true,false]);
});
it("uses quote-only requests, normalizes signed impact and caches the timestamp", async()=>{
 const {GET}=await import("@/app/api/quote/route");
 const {USDC}=await import("./quote");
 const mint="So11111111111111111111111111111111111111112";
 const mock=vi.fn(async (url:string)=>{
   expect(new URL(url).searchParams.has("taker")).toBe(false);
   return Response.json({inputMint:mint,outputMint:USDC,inAmount:"100",outAmount:"6",priceImpact:-0.05});
 });
 vi.stubGlobal("fetch",mock);
 try {
   const request=new Request("http://localhost/?mint="+mint+"&amount=100");
   const data=await (await GET(request)).json();
   expect(data.impact).toBeCloseTo(-0.0005,8);
   expect(await (await GET(request)).json()).toEqual(data);
   expect(mock).toHaveBeenCalledTimes(1);
 } finally { vi.unstubAllGlobals(); }
});
