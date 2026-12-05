import {it,expect} from "vitest";
import {guarded} from "./guard";
it("bounds requests independently of client parameters",async()=>{
 const get=guarded(()=>Response.json({}));
 for(let i=0;i<16;i++) expect((await get(new Request("http://localhost/?n="+i))).status).toBe(200);
 expect((await get(new Request("http://localhost"))).status).toBe(429);
});
