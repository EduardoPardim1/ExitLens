import {guarded} from "@/lib/guard";
import {poolPanel} from "@/lib/coingecko/client";
import {validateSolanaAddress} from "@/lib/solana/validation";
function handle(request:Request){
  const mint=new URL(request.url).searchParams.get("mint")?.trim() ?? "";
  if(!validateSolanaAddress(mint).valid) return Response.json({error:"Invalid mint"},{status:400});
  return poolPanel(mint);
}
export const GET = guarded(handle);
