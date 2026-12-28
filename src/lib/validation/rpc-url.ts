export type RpcUrlValidation =
  | { valid: true; normalized: string }
  | { valid: false; message: string };

export function validateRpcUrl(input: string): RpcUrlValidation {
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return { valid: false, message: "Enter an RPC URL." };
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return {
      valid: false,
      message: "Enter a valid URL, e.g. https://rpc.example.com",
    };
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return {
      valid: false,
      message:
        "RPC URLs must use https:// (http:// is allowed for localhost only).",
    };
  }

  const isLocal =
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1" ||
    url.hostname === "[::1]" ||
    url.hostname === "::1";

  if (url.protocol === "http:" && !isLocal) {
    return {
      valid: false,
      message:
        "Use https:// for remote RPC URLs (http:// is allowed for localhost only).",
    };
  }

  if (url.username || url.password) {
    return { valid: false, message: "Embedded URL credentials are not supported." };
  }

  if (!url.hostname) {
    return { valid: false, message: "The URL is missing a host." };
  }

  return { valid: true, normalized: url.toString() };
}

export function validateApiKey(input: string): string | null {
  const trimmed = input.trim();
  if (trimmed.length === 0) return "Enter an API key.";
  if (/\s/.test(trimmed)) return "API keys cannot contain spaces.";
  if (trimmed.length > 256) return "That API key looks too long.";
  if (!/^[A-Za-z0-9._~-]+$/.test(trimmed)) {
    return "That API key contains unexpected characters.";
  }
  return null;
}

export interface PerChainUrlError {
  chainId: number;
  message: string;
}

export function validatePerChainUrls(
  urls: Record<number, string>,
): PerChainUrlError[] {
  const errors: PerChainUrlError[] = [];
  for (const [chainIdKey, raw] of Object.entries(urls)) {
    if (!raw || raw.trim().length === 0) continue;
    const result = validateRpcUrl(raw);
    if (!result.valid) {
      errors.push({ chainId: Number(chainIdKey), message: result.message });
    }
  }
  return errors;
}
