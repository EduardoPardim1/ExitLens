import "server-only";
import { isIP } from "node:net";

type State = {active:number; calls:{ip:string;time:number}[]};
const shared = globalThis as typeof globalThis & {exitLensGuard?:State};
const state:State = shared.exitLensGuard ??= {active:0,calls:[]};

export function guarded<T extends Request>(run:(request:T)=>Promise<Response>|Response) {
  return async (request:T) => {
    const forwarded = process.env.RENDER ? request.headers.get("x-forwarded-for")?.split(",").pop()?.trim() : "";
    const ip = forwarded && isIP(forwarded) ? forwarded : "shared";
    const time = Date.now();
    state.calls = state.calls.filter(c=>c.time>time-60000);
    if (state.active>=3 || state.calls.length>=60 || state.calls.filter(c=>c.ip===ip).length>=16)
      return Response.json({error:"Request limit reached. Retry in one minute."},{status:429,headers:{"Retry-After":"60"}});
    state.calls.push({ip,time});
    state.active++;
    try {
      const r=await run(request);
      if(r.status===429) r.headers.set("Retry-After","60");
      r.headers.set("Cache-Control","private, no-store");
      return r;
    } finally { state.active--; }
  };
}
