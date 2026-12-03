import { describe, expect, it } from "vitest";
import { validateSolanaAddress } from "./validation";

describe("validateSolanaAddress", () => {
  it("accepts valid 32-byte Base58 Solana public addresses", () => {
    const res1 = validateSolanaAddress("  7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU  ");
    expect(res1.valid).toBe(true);
    expect(res1.normalized).toBe("7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU");

    const res2 = validateSolanaAddress("So11111111111111111111111111111111111111112");
    expect(res2.valid).toBe(true);
  });

  it("rejects empty input", () => {
    const res = validateSolanaAddress("   ");
    expect(res.valid).toBe(false);
    expect(res.error).toBeDefined();
  });

  it("rejects mnemonic seed phrases with a security warning", () => {
    const res = validateSolanaAddress(
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about"
    );
    expect(res.valid).toBe(false);
    expect(res.securityWarning).toMatch(/seed phrases/i);
  });

  it("rejects JSON keypair byte arrays with a security warning", () => {
    const res = validateSolanaAddress("[12, 44, 89, 201, 15, 33]");
    expect(res.valid).toBe(false);
    expect(res.securityWarning).toMatch(/private keys/i);
  });

  it("rejects 64-byte secret keys", () => {
    const fakeSecret = "5".repeat(88);
    const res = validateSolanaAddress(fakeSecret);
    expect(res.valid).toBe(false);
    expect(res.securityWarning).toMatch(/private keys/i);
  });

  it("rejects EVM hex addresses and invalid Base58 characters", () => {
    const evm = validateSolanaAddress("0x742d35Cc6634C0532925a3b844Bc454e4438f44e");
    expect(evm.valid).toBe(false);
    expect(evm.error).toMatch(/EVM/i);

    const badChars = validateSolanaAddress("0OIl111111111111111111111111111111111111111");
    expect(badChars.valid).toBe(false);
  });
});
