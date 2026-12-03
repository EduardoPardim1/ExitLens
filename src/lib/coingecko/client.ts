import { getKnownTokenMetadata, NATIVE_SOL_MINT } from "@/lib/solana/tokens";

export type CoinGeckoAuthTier = "pro" | "demo" | "public-keyless";

export interface CoinGeckoTokenMarketData {
  mint: string;
  symbol?: string;
  name?: string;
  priceUsd: number | null;
  volume24hUsd: number | null;
  marketCapUsd: number | null;
  priceChange24hPct: number | null;
  poolReserveUsd: number | null;
  topPoolName?: string | null;
  topPoolDex?: string | null;
  liquiditySource: "geckoterminal-reserve" | "coingecko-volume-proxy" | "none";
  sourceEndpoint: string;
}

export interface CoinGeckoMarketBatchResult {
  tier: CoinGeckoAuthTier;
  keyConfigured: boolean;
  fetchedAt: string;
  cacheHit: boolean;
  status: "ok" | "partial" | "rate_limited" | "error";
  tokens: Record<string, CoinGeckoTokenMarketData>;
  warnings: string[];
}

interface CacheEntry {
  expiresAt: number;
  data: CoinGeckoTokenMarketData;
}

// Align with CoinGecko Onchain 60-second refresh cadence
const CACHE_TTL_MS = 60_000;
const tokenMarketCache = new Map<string, CacheEntry>();

export function getCoinGeckoConfig(): {
  apiKey: string | null;
  tier: CoinGeckoAuthTier;
  baseUrl: string;
  headers: Record<string, string>;
  onchainBatchLimit: number;
} {
  const rawKey = process.env.COINGECKO_API_KEY?.trim() || "";
  const rawTier = process.env.COINGECKO_API_TIER?.trim().toLowerCase();

  if (!rawKey) {
    return {
      apiKey: null,
      tier: "public-keyless",
      baseUrl: "https://api.coingecko.com/api/v3",
      headers: { Accept: "application/json" },
      onchainBatchLimit: 1,
    };
  }

  if (rawTier === "pro") {
    return {
      apiKey: rawKey,
      tier: "pro",
      baseUrl: "https://pro-api.coingecko.com/api/v3",
      headers: {
        Accept: "application/json",
        "x-cg-pro-api-key": rawKey,
      },
      // Analyst / Pro plans support up to 50 token addresses per /onchain/tokens/multi call
      onchainBatchLimit: 50,
    };
  }

  return {
    apiKey: rawKey,
    tier: "demo",
    baseUrl: "https://api.coingecko.com/api/v3",
    headers: {
      Accept: "application/json",
      "x-cg-demo-api-key": rawKey,
    },
    onchainBatchLimit: 30,
  };
}

async function fetchJsonWithTimeout<T>(
  url: string,
  headers: Record<string, string>,
  timeoutMs = 12_000
): Promise<{ status: number; data: T | null; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: "GET",
      headers,
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      return {
        status: res.status,
        data: null,
        error: `CoinGecko HTTP ${res.status}`,
      };
    }

    const data = (await res.json()) as T;
    return { status: res.status, data };
  } catch (err) {
    return {
      status: 0,
      data: null,
      error: err instanceof Error ? err.message : "Network error",
    };
  } finally {
    clearTimeout(timer);
  }
}

type SimplePriceResponse = Record<
  string,
  {
    usd?: number;
    usd_24h_vol?: number;
    usd_24h_change?: number;
    usd_market_cap?: number;
  }
>;

interface OnchainPoolIncluded {
  id?: string;
  type?: string;
  attributes?: {
    name?: string;
    reserve_in_usd?: string | null;
  };
  relationships?: {
    dex?: {
      data?: {
        id?: string;
      };
    };
  };
}

interface OnchainMultiTokensResponse {
  data?: Array<{
    id?: string;
    attributes?: {
      address?: string;
      name?: string;
      symbol?: string;
      price_usd?: string | null;
      fdv_usd?: string | null;
      market_cap_usd?: string | null;
      total_reserve_in_usd?: string | null;
      volume_usd?: {
        h24?: string | null;
      };
    };
    relationships?: {
      top_pools?: {
        data?: Array<{ id?: string; type?: string }>;
      };
    };
  }>;
  included?: OnchainPoolIncluded[];
}

function parseNumeric(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined) return null;
  const num = typeof val === "number" ? val : Number(val);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

/**
 * Queries CoinGecko server-side for Solana native and SPL token prices,
 * 24h volumes, and on-chain DEX reserve liquidity + top pool metadata.
 */
export async function fetchCoinGeckoSolanaMarketData(
  mints: string[]
): Promise<CoinGeckoMarketBatchResult> {
  const config = getCoinGeckoConfig();
  const now = Date.now();
  const fetchedAt = new Date(now).toISOString();
  const warnings: string[] = [];
  const resultTokens: Record<string, CoinGeckoTokenMarketData> = {};

  const uniqueMints = Array.from(new Set(mints)).filter(Boolean);
  const uncachedMints: string[] = [];

  for (const mint of uniqueMints) {
    const cached = tokenMarketCache.get(mint);
    if (cached && cached.expiresAt > now) {
      resultTokens[mint] = cached.data;
    } else {
      uncachedMints.push(mint);
    }
  }

  if (uncachedMints.length === 0) {
    return {
      tier: config.tier,
      keyConfigured: Boolean(config.apiKey),
      fetchedAt,
      cacheHit: true,
      status: "ok",
      tokens: resultTokens,
      warnings,
    };
  }

  let rateLimited = false;
  let hadError = false;

  // 1. Batch-fetch known CoinGecko IDs (including native SOL) via /simple/price
  const idToMints = new Map<string, string[]>();
  for (const mint of uncachedMints) {
    const known = getKnownTokenMetadata(mint);
    if (known?.coingeckoId) {
      const list = idToMints.get(known.coingeckoId) ?? [];
      list.push(mint);
      idToMints.set(known.coingeckoId, list);
    }
  }

  if (idToMints.size > 0) {
    const idsParam = Array.from(idToMints.keys()).join(",");
    const simplePriceUrl = `${config.baseUrl}/simple/price?ids=${encodeURIComponent(
      idsParam
    )}&vs_currencies=usd&include_24hr_vol=true&include_24hr_change=true&include_market_cap=true`;

    const simpleRes = await fetchJsonWithTimeout<SimplePriceResponse>(
      simplePriceUrl,
      config.headers
    );

    if (simpleRes.status === 429) {
      rateLimited = true;
      warnings.push("CoinGecko rate limit (429) reached while querying /simple/price.");
    } else if (!simpleRes.data) {
      hadError = true;
      warnings.push(`CoinGecko /simple/price unavailable (${simpleRes.error ?? "empty payload"}).`);
    } else {
      for (const [cgId, mappedMints] of idToMints.entries()) {
        const quote = simpleRes.data[cgId];
        if (!quote || typeof quote.usd !== "number") continue;

        const volume24h = parseNumeric(quote.usd_24h_vol);
        for (const mint of mappedMints) {
          const known = getKnownTokenMetadata(mint);
          const entry: CoinGeckoTokenMarketData = {
            mint,
            symbol: known?.symbol,
            name: known?.name,
            priceUsd: parseNumeric(quote.usd),
            volume24hUsd: volume24h,
            marketCapUsd: parseNumeric(quote.usd_market_cap),
            priceChange24hPct:
              typeof quote.usd_24h_change === "number" ? quote.usd_24h_change : null,
            poolReserveUsd: null,
            topPoolName: null,
            topPoolDex: null,
            liquiditySource: volume24h ? "coingecko-volume-proxy" : "none",
            sourceEndpoint: "/api/v3/simple/price",
          };
          resultTokens[mint] = entry;
          tokenMarketCache.set(mint, { expiresAt: now + CACHE_TTL_MS, data: entry });
        }
      }
    }
  }

  // 2. When API key is configured, enrich SPL tokens via Onchain API (50/batch on Pro/Analyst, 30/batch on Demo)
  const splMints = uncachedMints.filter((m) => m !== NATIVE_SOL_MINT).slice(0, 150);

  if (splMints.length > 0 && config.apiKey && !rateLimited) {
    const batches = chunkArray(splMints, config.onchainBatchLimit);
    const batchResults = await Promise.all(
      batches.map((batch) => {
        const onchainUrl = `${config.baseUrl}/onchain/networks/solana/tokens/multi/${encodeURIComponent(
          batch.join(",")
        )}?include=top_pools`;
        return fetchJsonWithTimeout<OnchainMultiTokensResponse>(onchainUrl, config.headers);
      })
    );

    for (const onchainRes of batchResults) {
      if (onchainRes.status === 429) {
        rateLimited = true;
        warnings.push("CoinGecko onchain rate limit (429) reached.");
        continue;
      }

      if (!onchainRes.data?.data) {
        if (onchainRes.error) {
          warnings.push(
            `CoinGecko onchain reserve query returned ${onchainRes.error}; falling back where available.`
          );
        }
        continue;
      }

      const poolMap = new Map<string, OnchainPoolIncluded>();
      for (const inc of onchainRes.data.included ?? []) {
        if (inc.id) poolMap.set(inc.id, inc);
      }

      for (const item of onchainRes.data.data) {
        const attr = item.attributes;
        const mint = attr?.address;
        if (!mint) continue;

        const topPoolId = item.relationships?.top_pools?.data?.[0]?.id;
        const topPool = topPoolId ? poolMap.get(topPoolId) : undefined;
        const topPoolName = topPool?.attributes?.name ?? null;
        const topPoolDex = topPool?.relationships?.dex?.data?.id ?? null;

        const existing = resultTokens[mint];
        const priceUsd = parseNumeric(attr.price_usd) ?? existing?.priceUsd ?? null;
        const volume24hUsd = parseNumeric(attr.volume_usd?.h24) ?? existing?.volume24hUsd ?? null;
        const poolReserveUsd = parseNumeric(attr.total_reserve_in_usd);
        const marketCapUsd =
          parseNumeric(attr.market_cap_usd ?? attr.fdv_usd) ?? existing?.marketCapUsd ?? null;

        const entry: CoinGeckoTokenMarketData = {
          mint,
          symbol: attr.symbol || existing?.symbol,
          name: attr.name || existing?.name,
          priceUsd,
          volume24hUsd,
          marketCapUsd,
          priceChange24hPct: existing?.priceChange24hPct ?? null,
          poolReserveUsd,
          topPoolName,
          topPoolDex,
          liquiditySource:
            poolReserveUsd !== null && poolReserveUsd > 0
              ? "geckoterminal-reserve"
              : volume24hUsd !== null && volume24hUsd > 0
                ? "coingecko-volume-proxy"
                : "none",
          sourceEndpoint: "/api/v3/onchain/networks/solana/tokens/multi",
        };
        resultTokens[mint] = entry;
        tokenMarketCache.set(mint, { expiresAt: now + CACHE_TTL_MS, data: entry });
      }
    }

    // 3. Fallback for any remaining SPL mints not returned by /onchain
    const missingMints = splMints.filter((m) => !resultTokens[m]?.priceUsd).slice(0, 50);
    if (missingMints.length > 0 && !rateLimited) {
      const simpleTokenUrl = `${config.baseUrl}/simple/token_price/solana?contract_addresses=${encodeURIComponent(
        missingMints.join(",")
      )}&vs_currencies=usd&include_24hr_vol=true&include_24hr_change=true&include_market_cap=true`;

      const simpleTokenRes = await fetchJsonWithTimeout<SimplePriceResponse>(
        simpleTokenUrl,
        config.headers
      );

      if (simpleTokenRes.status === 429) {
        rateLimited = true;
        warnings.push("CoinGecko /simple/token_price/solana rate limit (429) reached.");
      } else if (simpleTokenRes.data) {
        for (const mint of missingMints) {
          const item = simpleTokenRes.data[mint] ?? simpleTokenRes.data[mint.toLowerCase()];
          if (!item || typeof item.usd !== "number") continue;

          const volume24hUsd = parseNumeric(item.usd_24h_vol);
          const entry: CoinGeckoTokenMarketData = {
            mint,
            priceUsd: parseNumeric(item.usd),
            volume24hUsd,
            marketCapUsd: parseNumeric(item.usd_market_cap),
            priceChange24hPct:
              typeof item.usd_24h_change === "number" ? item.usd_24h_change : null,
            poolReserveUsd: null,
            topPoolName: null,
            topPoolDex: null,
            liquiditySource: volume24hUsd ? "coingecko-volume-proxy" : "none",
            sourceEndpoint: "/api/v3/simple/token_price/solana",
          };
          resultTokens[mint] = entry;
          tokenMarketCache.set(mint, { expiresAt: now + CACHE_TTL_MS, data: entry });
        }
      }
    }
  } else if (splMints.length > 0 && !config.apiKey) {
    // Keyless fallback: query up to 2 unmapped SPL mints individually (CoinGecko keyless allows 1 address/req)
    const unmappedSpl = splMints.filter((m) => !resultTokens[m]?.priceUsd).slice(0, 2);
    for (const mint of unmappedSpl) {
      if (rateLimited) break;
      const singleUrl = `${config.baseUrl}/simple/token_price/solana?contract_addresses=${encodeURIComponent(
        mint
      )}&vs_currencies=usd&include_24hr_vol=true&include_24hr_change=true`;
      const singleRes = await fetchJsonWithTimeout<SimplePriceResponse>(singleUrl, config.headers);
      if (singleRes.status === 429) {
        rateLimited = true;
        break;
      }
      const item = singleRes.data?.[mint] ?? singleRes.data?.[mint.toLowerCase()];
      if (item && typeof item.usd === "number") {
        const volume24hUsd = parseNumeric(item.usd_24h_vol);
        const entry: CoinGeckoTokenMarketData = {
          mint,
          priceUsd: parseNumeric(item.usd),
          volume24hUsd,
          marketCapUsd: null,
          priceChange24hPct:
            typeof item.usd_24h_change === "number" ? item.usd_24h_change : null,
          poolReserveUsd: null,
          topPoolName: null,
          topPoolDex: null,
          liquiditySource: volume24hUsd ? "coingecko-volume-proxy" : "none",
          sourceEndpoint: "/api/v3/simple/token_price/solana",
        };
        resultTokens[mint] = entry;
        tokenMarketCache.set(mint, { expiresAt: now + CACHE_TTL_MS, data: entry });
      }
    }
  }

  if (!config.apiKey) {
    warnings.push(
      "CoinGecko API key is not configured: using keyless /simple/price for core assets. Add COINGECKO_API_KEY in .env.local to unlock Onchain DEX pool reserves (total_reserve_in_usd) for long-tail SPL tokens."
    );
  }

  const status = rateLimited
    ? "rate_limited"
    : hadError && Object.keys(resultTokens).length === 0
      ? "error"
      : warnings.length > 0
        ? "partial"
        : "ok";

  return {
    tier: config.tier,
    keyConfigured: Boolean(config.apiKey),
    fetchedAt,
    cacheHit: false,
    status,
    tokens: resultTokens,
    warnings,
  };
}
