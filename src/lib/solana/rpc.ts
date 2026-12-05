import { getKnownTokenMetadata, NATIVE_SOL_MINT } from "./tokens";
import { validateSolanaAddress } from "./validation";

export const SPL_TOKEN_PROGRAM_ID = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const TOKEN_2022_PROGRAM_ID = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
const DEFAULT_SOLANA_RPC_URL = "https://api.mainnet-beta.solana.com";
const LAMPORTS_PER_SOL = 1_000_000_000;

export interface RawTokenHolding {
  mint: string;
  program: "native" | "spl-token" | "token-2022";
  symbol: string;
  name: string;
  rawAmount?: string;
  amount: number;
  decimals: number;
  tokenAccountCount: number;
}

export interface SolanaWalletSnapshot {
  address: string;
  rpcHost: string;
  slot: number | null;
  fetchedAt: string;
  solBalance: number;
  totalTokenAccounts: number;
  nonZeroTokenAccounts: number;
  holdings: RawTokenHolding[];
  warnings: string[];
}

interface JsonRpcResponse<T> {
  jsonrpc: string;
  id: number;
  result?: T;
  error?: {
    code: number;
    message: string;
  };
}

interface GetBalanceResult {
  context: { slot: number };
  value: number;
}

interface ParsedTokenAccountItem {
  account: {
    data: {
      parsed?: {
        info?: {
          mint?: string;
          tokenAmount?: {
            uiAmount?: number | null;
            uiAmountString?: string;
            amount?: string;
            decimals?: number;
          };
        };
      };
    };
  };
}

interface GetTokenAccountsResult {
  context: { slot: number };
  value: ParsedTokenAccountItem[];
}

export function sanitizeRpcHost(rpcUrl: string): string {
  try {
    const parsed = new URL(rpcUrl);
    return parsed.host;
  } catch {
    return "custom-rpc";
  }
}

let retryAt=0;
async function callSolanaRpc<T>(
  rpcUrl: string,
  method: string,
  params: unknown[],
  timeoutMs = 12_000
): Promise<T> {
  if(Date.now()<retryAt) throw new Error('Solana cooldown');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(rpcUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method,
        params,
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    if (response.status===429) retryAt=Date.now()+60000;
    if (!response.ok) {
      throw new Error(`Solana RPC HTTP ${response.status} (${response.statusText})`);
    }

    const payload = (await response.json()) as JsonRpcResponse<T>;
    if (payload.error) {
      throw new Error(`Solana RPC error ${payload.error.code}: ${payload.error.message}`);
    }
    if (payload.result === undefined) {
      throw new Error(`Solana RPC returned empty result for ${method}`);
    }

    return payload.result;
  } finally {
    clearTimeout(timer);
  }
}

function accumulateTokenAccounts(
  accounts: ParsedTokenAccountItem[],
  program: "spl-token" | "token-2022",
  byMint: Map<string, RawTokenHolding>
): number {
  let nonZeroCount = 0;

  for (const item of accounts) {
    const info = item.account?.data?.parsed?.info;
    const mint = info?.mint;
    const tokenAmount = info?.tokenAmount;
    if (!mint || !tokenAmount) continue;

    const rawAmount = tokenAmount.amount;
    if (!rawAmount || !/^\d+$/.test(rawAmount) || tokenAmount.decimals === undefined)
      throw new Error("Missing RPC token units");
    const amount = Number(rawAmount) / 10 ** tokenAmount.decimals;

    if (!Number.isFinite(amount) || amount <= 0) continue;

    nonZeroCount += 1;
    const known = getKnownTokenMetadata(mint);
    const existing = byMint.get(mint);

    if (existing) {
      if (existing.decimals !== tokenAmount.decimals) throw new Error("Inconsistent decimals");
      existing.rawAmount = (BigInt(existing.rawAmount!) + BigInt(rawAmount)).toString();
      existing.amount = Number(existing.rawAmount) / 10 ** existing.decimals;
      existing.tokenAccountCount += 1;
    } else {
      byMint.set(mint, {
        mint,
        program,
        symbol: known?.symbol ?? `${mint.slice(0, 4)}...${mint.slice(-3)}`,
        name: known?.name ?? "Unverified SPL Token",
        amount, rawAmount,
        decimals: tokenAmount.decimals ?? 0,
        tokenAccountCount: 1,
      });
    }
  }

  return nonZeroCount;
}

/**
 * Fetches live native SOL and SPL/Token-2022 balances for a validated Solana public address.
 */
export class AccountTypeError extends Error {}
type Account = {owner:string; executable:boolean; space:number; data:{parsed?:{type:string}}};
export function accountKind(a: Account | null) {
  if (!a) return "Uninitialized address";
  if (a.executable) return "Executable program";
  if ([SPL_TOKEN_PROGRAM_ID,TOKEN_2022_PROGRAM_ID].includes(a.owner)) {
    if(a.data.parsed?.type==="mint") return "Token mint";
    if(a.data.parsed?.type==="account") return "Token account";
    return "Token program data";
  }
  return a.owner==="11111111111111111111111111111111" && a.space===0 && a.executable===false
    ? "System account" : "Program-owned or data account";
}

export async function fetchSolanaWalletSnapshot(address: string): Promise<SolanaWalletSnapshot> {
  const validation = validateSolanaAddress(address);
  if (!validation.valid) {
    throw new Error(validation.error ?? "Invalid Solana public address.");
  }

  const normalizedAddress = validation.normalized;
  const rpcUrl = process.env.SOLANA_RPC_URL?.trim() || DEFAULT_SOLANA_RPC_URL;
  const info = await callSolanaRpc<{value:Account|null}>(rpcUrl,"getAccountInfo",[normalizedAddress,{encoding:"jsonParsed",commitment:"confirmed"}]);
  const kind = accountKind(info.value);
  if (kind !== "System account") throw new AccountTypeError(kind+" · enter a funded system wallet address.");
  const rpcHost = sanitizeRpcHost(rpcUrl);
  const warnings: string[] = [];

  const [balanceRes, splRes, token2022Res] = await Promise.allSettled([
    callSolanaRpc<GetBalanceResult>(rpcUrl, "getBalance", [
      normalizedAddress,
      { commitment: "confirmed" },
    ]),
    callSolanaRpc<GetTokenAccountsResult>(rpcUrl, "getTokenAccountsByOwner", [
      normalizedAddress,
      { programId: SPL_TOKEN_PROGRAM_ID },
      { encoding: "jsonParsed", commitment: "confirmed" },
    ]),
    callSolanaRpc<GetTokenAccountsResult>(rpcUrl, "getTokenAccountsByOwner", [
      normalizedAddress,
      { programId: TOKEN_2022_PROGRAM_ID },
      { encoding: "jsonParsed", commitment: "confirmed" },
    ]),
  ]);

  if (balanceRes.status === "rejected") {
    throw new Error(
      `Unable to reach Solana RPC (${rpcHost}): ${
        balanceRes.reason instanceof Error ? balanceRes.reason.message : "Request failed"
      }`
    );
  }

  if (!Number.isSafeInteger(balanceRes.value.value)) throw new Error("Unsafe RPC lamport balance");
  const solBalance = balanceRes.value.value / LAMPORTS_PER_SOL;
  const slot = balanceRes.value.context?.slot ?? null;

  const holdingsMap = new Map<string, RawTokenHolding>();

  if (solBalance > 0) {
    holdingsMap.set(NATIVE_SOL_MINT, {
      mint: NATIVE_SOL_MINT,
      program: "native",
      symbol: "SOL",
      name: "Solana",
      amount: solBalance, rawAmount: String(balanceRes.value.value),
      decimals: 9,
      tokenAccountCount: 1,
    });
  }

  let totalTokenAccounts = 0;
  let nonZeroTokenAccounts = 0;

  if (splRes.status === "fulfilled") {
    totalTokenAccounts += splRes.value.value.length;
    nonZeroTokenAccounts += accumulateTokenAccounts(
      splRes.value.value,
      "spl-token",
      holdingsMap
    );
  } else {
    warnings.push(
      `SPL Token query partial failure: ${
        "RPC unavailable"
      }`
    );
  }

  if (token2022Res.status === "fulfilled") {
    totalTokenAccounts += token2022Res.value.value.length;
    nonZeroTokenAccounts += accumulateTokenAccounts(
      token2022Res.value.value,
      "token-2022",
      holdingsMap
    );
  } else {
    warnings.push(
      `Token-2022 query partial failure: ${
        "RPC unavailable"
      }`
    );
  }

  return {
    address: normalizedAddress,
    rpcHost,
    slot,
    fetchedAt: new Date().toISOString(),
    solBalance,
    totalTokenAccounts,
    nonZeroTokenAccounts,
    holdings: Array.from(holdingsMap.values()),
    warnings,
  };
}
