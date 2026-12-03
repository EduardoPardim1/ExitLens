import { afterEach, describe, expect, it } from "vitest";
import { getCoinGeckoConfig } from "./client";

describe("getCoinGeckoConfig", () => {
  const originalKey = process.env.COINGECKO_API_KEY;
  const originalTier = process.env.COINGECKO_API_TIER;

  afterEach(() => {
    process.env.COINGECKO_API_KEY = originalKey;
    process.env.COINGECKO_API_TIER = originalTier;
  });

  it("uses public-keyless mode when no key is configured", () => {
    delete process.env.COINGECKO_API_KEY;
    delete process.env.COINGECKO_API_TIER;
    const cfg = getCoinGeckoConfig();
    expect(cfg.tier).toBe("public-keyless");
    expect(cfg.baseUrl).toBe("https://api.coingecko.com/api/v3");
    expect(cfg.onchainBatchLimit).toBe(1);
  });

  it("uses Demo API header and 30-address batch limit for demo tier", () => {
    process.env.COINGECKO_API_KEY = "dummy-demo-key";
    process.env.COINGECKO_API_TIER = "demo";
    const cfg = getCoinGeckoConfig();
    expect(cfg.tier).toBe("demo");
    expect(cfg.baseUrl).toBe("https://api.coingecko.com/api/v3");
    expect(cfg.headers["x-cg-demo-api-key"]).toBe("dummy-demo-key");
    expect(cfg.onchainBatchLimit).toBe(30);
  });

  it("uses Pro API base URL, x-cg-pro-api-key header, and 50-address Analyst batch limit for pro tier", () => {
    process.env.COINGECKO_API_KEY = "dummy-pro-key";
    process.env.COINGECKO_API_TIER = "pro";
    const cfg = getCoinGeckoConfig();
    expect(cfg.tier).toBe("pro");
    expect(cfg.baseUrl).toBe("https://pro-api.coingecko.com/api/v3");
    expect(cfg.headers["x-cg-pro-api-key"]).toBe("dummy-pro-key");
    expect(cfg.onchainBatchLimit).toBe(50);
  });
});
