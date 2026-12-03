import { NextResponse } from "next/server";
import { getCoinGeckoConfig } from "@/lib/coingecko/client";
import { sanitizeRpcHost } from "@/lib/solana/rpc";

export async function GET() {
  const cg = getCoinGeckoConfig();
  const rpcUrl = process.env.SOLANA_RPC_URL?.trim() || "https://api.mainnet-beta.solana.com";

  return NextResponse.json({
    status: "ok",
    service: "ExitLens",
    timestamp: new Date().toISOString(),
    solanaRpcHost: sanitizeRpcHost(rpcUrl),
    coingecko: {
      keyConfigured: Boolean(cg.apiKey),
      tier: cg.tier,
      baseUrl: cg.baseUrl,
    },
  });
}
