export type RpcUrlValidation =
  | { valid: true; normalized: string }
  | { valid: false; message: string };

interface UrlValidationMessages {
  empty: string;
  invalid: string;
  protocol: string;
  remoteHttp: string;
  credentials: string;
  host: string;
}

function validateHttpUrl(
  input: string,
  messages: UrlValidationMessages,
): RpcUrlValidation {
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return { valid: false, message: messages.empty };
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return {
      valid: false,
      message: messages.invalid,
    };
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return {
      valid: false,
      message: messages.protocol,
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
      message: messages.remoteHttp,
    };
  }

  if (url.username || url.password) {
    return { valid: false, message: messages.credentials };
  }

  if (!url.hostname) {
    return { valid: false, message: messages.host };
  }

  return { valid: true, normalized: url.toString() };
}

export function validateRpcUrl(input: string): RpcUrlValidation {
  return validateHttpUrl(input, {
    empty: "Enter an RPC URL.",
    invalid: "Enter a valid URL, e.g. https://rpc.example.com",
    protocol:
      "RPC URLs must use https:// (http:// is allowed for localhost only).",
    remoteHttp:
      "Use https:// for remote RPC URLs (http:// is allowed for localhost only).",
    credentials: "Embedded URL credentials are not supported.",
    host: "The URL is missing a host.",
  });
}

export function validateExplorerUrl(input: string): RpcUrlValidation {
  const result = validateHttpUrl(input, {
    empty: "Enter a block explorer URL.",
    invalid:
      "Enter a valid block explorer URL, e.g. https://explorer.example.com",
    protocol:
      "Explorer URLs must use https:// (http:// is allowed for localhost only).",
    remoteHttp:
      "Use https:// for remote explorer URLs (http:// is allowed for localhost only).",
    credentials: "Embedded URL credentials are not supported.",
    host: "The URL is missing a host.",
  });
  if (!result.valid) return result;
  return { valid: true, normalized: result.normalized.replace(/\/+$/, "") };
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
