import bs58 from "bs58";

export interface AddressValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
  securityWarning?: string;
}

const SOLANA_ADDRESS_CHARS = /^[1-9A-HJ-NP-Za-km-z]+$/;

/**
 * Validates a public Solana wallet address (32-byte Ed25519 key encoded in Base58).
 * Explicitly detects and rejects private keys, byte arrays, and mnemonic seed phrases.
 */
export function validateSolanaAddress(rawInput: string): AddressValidationResult {
  const trimmed = rawInput.trim();

  if (!trimmed) {
    return {
      valid: false,
      normalized: "",
      error: "Enter a public Solana wallet address to inspect.",
    };
  }

  // Detect JSON byte array (common Solana CLI keypair format: [12, 34, ...])
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    return {
      valid: false,
      normalized: "",
      error: "Keypair byte arrays are not accepted.",
      securityWarning:
        "Never paste private keys or keypair JSON arrays. ExitLens only accepts read-only public wallet addresses.",
    };
  }

  // Detect mnemonic seed phrases (multiple space-separated words)
  const words = trimmed.split(/\s+/);
  if (words.length >= 4) {
    return {
      valid: false,
      normalized: "",
      error: "Mnemonic phrases are not accepted.",
      securityWarning:
        "Never enter seed phrases or recovery words anywhere. ExitLens only reads public addresses.",
    };
  }

  // Detect EVM / Hex address mistake
  if (trimmed.startsWith("0x") || trimmed.startsWith("0X")) {
    return {
      valid: false,
      normalized: "",
      error: "EVM hex addresses (0x...) are not supported. Enter a Base58 Solana public address.",
    };
  }

  if (trimmed.length < 32 || trimmed.length > 44) {
    // Check if it looks like a 64-byte base58 private key (~87-88 chars)
    if (trimmed.length >= 80 && SOLANA_ADDRESS_CHARS.test(trimmed)) {
      return {
        valid: false,
        normalized: "",
        error: "Input length matches a secret key, not a public address.",
        securityWarning:
          "Never paste private keys. ExitLens only accepts 32-byte public Solana addresses.",
      };
    }

    return {
      valid: false,
      normalized: "",
      error: "Invalid Solana address length. Public addresses are 32–44 Base58 characters.",
    };
  }

  if (!SOLANA_ADDRESS_CHARS.test(trimmed)) {
    return {
      valid: false,
      normalized: "",
      error: "Invalid Base58 characters (0, O, I, l are not valid in Solana addresses).",
    };
  }

  try {
    const decoded = bs58.decode(trimmed);
    if (decoded.length !== 32) {
      return {
        valid: false,
        normalized: "",
        error: `Decoded key must be 32 bytes (received ${decoded.length} bytes).`,
        securityWarning:
          decoded.length === 64
            ? "Never paste 64-byte private keys. Only submit public wallet addresses."
            : undefined,
      };
    }

    return {
      valid: true,
      normalized: trimmed,
    };
  } catch {
    return {
      valid: false,
      normalized: "",
      error: "Unable to decode Base58 public key. Verify the address and try again.",
    };
  }
}
