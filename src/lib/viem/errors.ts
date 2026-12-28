import { InvalidAddressError } from "viem";

import type { EndpointSource, RpcAttempt, RpcErrorKind } from "@/types/rpc";
import { isAbortError } from "@/lib/utils/concurrency";

interface ErrorNode {
  name?: unknown;
  code?: unknown;
  status?: unknown;
  shortMessage?: unknown;
  message?: unknown;
  details?: unknown;
  cause?: unknown;
}

export class RpcRouterError extends Error {
  readonly kind: RpcErrorKind;
  readonly chainId: number;
  readonly attempts: RpcAttempt[];

  constructor(params: {
    kind: RpcErrorKind;
    message: string;
    chainId: number;
    attempts?: RpcAttempt[];
  }) {
    super(params.message);
    this.name = "RpcRouterError";
    this.kind = params.kind;
    this.chainId = params.chainId;
    this.attempts = params.attempts ?? [];
  }
}

const ALWAYS_FALLBACK_KINDS: ReadonlySet<RpcErrorKind> = new Set([
  "network",
  "timeout",
  "rate_limit",
  "http",
  "invalid_response",
  "chain_mismatch",
]);

const PUBLIC_ONLY_FALLBACK_KINDS: ReadonlySet<RpcErrorKind> = new Set([
  "unauthorized",
  "unsupported_method",
  "unknown",
]);

/**
 * Decides whether a failed endpoint should hand over to the next candidate.
 * Contract-level, validation and aborted errors never trigger fallback.
 * A rejected key (401/403) only falls back away from public endpoints.
 */
export function canFallbackToNextEndpoint(
  kind: RpcErrorKind,
  source: EndpointSource,
): boolean {
  if (kind === "aborted") return false;
  if (kind === "unconfigured" || kind === "unsupported_chain") return false;
  if (ALWAYS_FALLBACK_KINDS.has(kind)) return true;
  if (PUBLIC_ONLY_FALLBACK_KINDS.has(kind)) return source === "public";
  return false;
}

/** True when the error indicates an endpoint/transport problem, not a contract problem. */
export function isEndpointFailure(kind: RpcErrorKind): boolean {
  return (
    kind === "network" ||
    kind === "timeout" ||
    kind === "rate_limit" ||
    kind === "http" ||
    kind === "unauthorized" ||
    kind === "invalid_response" ||
    kind === "chain_mismatch"
  );
}

function collectErrorChain(error: unknown): ErrorNode[] {
  const nodes: ErrorNode[] = [];
  const seen = new Set<unknown>();
  let current: unknown = error;
  while (
    typeof current === "object" &&
    current !== null &&
    !seen.has(current) &&
    nodes.length < 12
  ) {
    seen.add(current);
    nodes.push(current as ErrorNode);
    current = (current as ErrorNode).cause;
  }
  return nodes;
}

function nameOf(node: ErrorNode): string {
  return typeof node.name === "string" ? node.name : "";
}

function textOf(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function statusOf(node: ErrorNode): number | null {
  if (typeof node.status === "number") return node.status;
  return null;
}

function firstNumberCode(nodes: ErrorNode[]): number | null {
  for (const node of nodes) {
    if (typeof node.code === "number") return node.code;
    if (typeof node.code === "string" && /^-?\d+$/.test(node.code)) {
      return Number(node.code);
    }
  }
  return null;
}

/** Removes URLs (paths can contain API keys) and known secrets from text. */
export function sanitizeErrorMessage(value: string, secrets: string[] = []): string {
  let text = value;
  for (const secret of secrets) {
    if (!secret || secret.length < 4) continue;
    text = text.split(secret).join("[redacted]");
  }
  text = text.replace(/https?:\/\/[^\s"'`<>()]+/gi, (match) => {
    try {
      const url = new URL(match);
      return `${url.protocol}//${url.host}/…`;
    } catch {
      return "[url]";
    }
  });
  text = text.replace(/\s+/g, " ").trim();
  return text.length > 220 ? `${text.slice(0, 217)}…` : text;
}

export interface ClassifiedRpcError {
  kind: RpcErrorKind;
  message: string;
}

export interface ErrorContext {
  host?: string;
  secrets?: string[];
}

function classifyHttpStatus(status: number, host: string): ClassifiedRpcError {
  if (status === 429) {
    return {
      kind: "rate_limit",
      message: `The RPC endpoint rate-limited this request (HTTP 429${host ? ` on ${host}` : ""}).`,
    };
  }
  if (status === 401 || status === 403) {
    return {
      kind: "unauthorized",
      message: `The RPC endpoint rejected the request (HTTP ${status}${host ? ` on ${host}` : ""}). Check your API key or endpoint URL.`,
    };
  }
  if (status >= 500) {
    return {
      kind: "http",
      message: `The RPC endpoint returned HTTP ${status}${host ? ` on ${host}` : ""}.`,
    };
  }
  return {
    kind: "http",
    message: `The RPC endpoint returned HTTP ${status}${host ? ` on ${host}` : ""}.`,
  };
}

export function classifyRpcError(
  error: unknown,
  context: ErrorContext = {},
): ClassifiedRpcError {
  if (error instanceof RpcRouterError) {
    return { kind: error.kind, message: error.message };
  }

  if (isAbortError(error)) {
    return { kind: "aborted", message: "The request was canceled." };
  }

  if (error instanceof InvalidAddressError) {
    return {
      kind: "invalid_address",
      message: "The wallet address is not valid for this chain.",
    };
  }

  const host = context.host ?? "";
  const nodes = collectErrorChain(error);
  const names = nodes.map(nameOf);
  const combinedText = sanitizeErrorMessage(
    nodes
      .map((node) =>
        [textOf(node.shortMessage), textOf(node.details), textOf(node.message)]
          .filter(Boolean)
          .join(" "),
      )
      .join(" "),
    context.secrets,
  );
  const lowerText = combinedText.toLowerCase();

  // 1. Timeouts
  if (names.includes("TimeoutError") || lowerText.includes("timed out")) {
    return {
      kind: "timeout",
      message: `The RPC request timed out${host ? ` (${host})` : ""}.`,
    };
  }

  // 2. Chain ID mismatch
  if (
    names.includes("ChainMismatchError") ||
    lowerText.includes("chain mismatch") ||
    lowerText.includes("does not match the target chain")
  ) {
    return {
      kind: "chain_mismatch",
      message: `Chain ID mismatch${host ? ` on ${host}` : ""}: the endpoint is serving a different network.`,
    };
  }

  // 3. HTTP transport errors
  for (const node of nodes) {
    const status = statusOf(node);
    if (status !== null && (names.includes("HttpRequestError") || names.length > 0)) {
      return classifyHttpStatus(status, host);
    }
  }
  if (names.includes("HttpRequestError")) {
    if (
      /fetch failed|failed to fetch|econnrefused|enotfound|eai_again|network|socket|connection reset|load failed|nc socket|dns/i.test(
        combinedText,
      )
    ) {
      return {
        kind: "network",
        message: `Could not reach the RPC endpoint${host ? ` (${host})` : ""}.`,
      };
    }
    return {
      kind: "http",
      message: `The RPC endpoint returned an HTTP error${host ? ` (${host})` : ""}.`,
    };
  }

  // 4. Contract / call errors are never treated as endpoint failures.
  if (
    names.some(
      (name) =>
        name.startsWith("ContractFunction") ||
        name === "AbiDecodingDataSizeTooSmallError" ||
        name === "AbiEncodingLengthMismatchError" ||
        name === "CallExecutionError",
    ) ||
    lowerText.includes("execution reverted") ||
    lowerText.includes("returned no data") ||
    lowerText.includes("call revert exception") ||
    lowerText.includes("contract function")
  ) {
    return {
      kind: "contract_error",
      message:
        "The contract call failed. The address may not be an ERC-20 contract, or the call reverted.",
    };
  }

  // 5. Known viem / JSON-RPC error classes
  if (names.includes("LimitExceededRpcError")) {
    return {
      kind: "rate_limit",
      message: `The RPC endpoint rate-limited this request${host ? ` (${host})` : ""}.`,
    };
  }
  if (
    names.includes("MethodNotFoundRpcError") ||
    names.includes("UnsupportedProviderMethodError") ||
    names.includes("ResourceNotFoundRpcError") ||
    names.includes("UnimplementedRpcError")
  ) {
    return {
      kind: "unsupported_method",
      message: `The RPC endpoint does not support a required method${host ? ` (${host})` : ""}.`,
    };
  }
  if (names.includes("InvalidParamsRpcError") || names.includes("InvalidAddressError")) {
    return {
      kind: names.includes("InvalidAddressError") ? "invalid_address" : "invalid_params",
      message:
        names.includes("InvalidAddressError")
          ? "The wallet address is not valid for this chain."
          : "The RPC endpoint rejected the request parameters.",
    };
  }

  const code = firstNumberCode(nodes);
  if (code !== null) {
    if (code === -32005 || code === -32016 || code === -32051 || code === 429) {
      return {
        kind: "rate_limit",
        message: `The RPC endpoint rate-limited this request${host ? ` (${host})` : ""}.`,
      };
    }
    if (code === -32601 || code === -32004) {
      return {
        kind: "unsupported_method",
        message: `The RPC endpoint does not support a required method${host ? ` (${host})` : ""}.`,
      };
    }
    if (code === -32602 || code === -32600 || code === -32700) {
      return {
        kind: "invalid_params",
        message: "The RPC endpoint rejected the request parameters.",
      };
    }
    if (code === -32603 || code === -32000 || code === -32015) {
      return {
        kind: "invalid_response",
        message: `The RPC endpoint returned an internal error response${host ? ` (${host})` : ""}.`,
      };
    }
  }

  // 6. Message keyword fallbacks (some providers return non-standard errors)
  if (
    /rate limit|too many requests|limit exceeded|quota|computing units|request limit|throttl/i.test(
      lowerText,
    )
  ) {
    return {
      kind: "rate_limit",
      message: `The RPC endpoint rate-limited this request${host ? ` (${host})` : ""}.`,
    };
  }
  if (/invalid api key|api key|unauthorized|forbidden|authentication/i.test(lowerText)) {
    return {
      kind: "unauthorized",
      message: `The RPC endpoint rejected the request${host ? ` (${host})` : ""}. Check your API key or endpoint URL.`,
    };
  }
  if (/method not found|method not supported|unsupported method|does not exist/i.test(lowerText)) {
    return {
      kind: "unsupported_method",
      message: `The RPC endpoint does not support a required method${host ? ` (${host})` : ""}.`,
    };
  }
  if (/invalid response|invalid json|parse error|failed to parse|unexpected token/i.test(lowerText)) {
    return {
      kind: "invalid_response",
      message: `The RPC endpoint returned an invalid response${host ? ` (${host})` : ""}.`,
    };
  }
  if (
    /fetch failed|failed to fetch|econnrefused|enotfound|eai_again|network|socket|connection|load failed/i.test(
      lowerText,
    )
  ) {
    return {
      kind: "network",
      message: `Could not reach the RPC endpoint${host ? ` (${host})` : ""}.`,
    };
  }

  return {
    kind: "unknown",
    message: `The RPC request failed${host ? ` (${host})` : ""}${
      combinedText ? `: ${combinedText}` : "."
    }`,
  };
}

export function errorKindLabel(kind: RpcErrorKind): string {
  switch (kind) {
    case "network":
      return "Network error";
    case "timeout":
      return "Timed out";
    case "rate_limit":
      return "Rate limited";
    case "http":
      return "HTTP error";
    case "unauthorized":
      return "Unauthorized";
    case "invalid_response":
      return "Invalid RPC response";
    case "unsupported_method":
      return "Unsupported method";
    case "chain_mismatch":
      return "Chain ID mismatch";
    case "invalid_address":
      return "Invalid address";
    case "invalid_params":
      return "Invalid parameters";
    case "contract_error":
      return "Contract call failed";
    case "unsupported_chain":
      return "Unsupported chain";
    case "unconfigured":
      return "Not configured";
    case "aborted":
      return "Canceled";
    case "unknown":
    default:
      return "RPC error";
  }
}
