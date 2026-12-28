export type RpcStrategy = "free-first" | "paid-only";

export type ProviderId =
  | "alchemy"
  | "infura"
  | "quicknode"
  | "ankr"
  | "custom";

export type EndpointSource = "public" | "paid-provider" | "per-chain";

export type RpcErrorKind =
  | "network"
  | "timeout"
  | "rate_limit"
  | "http"
  | "unauthorized"
  | "invalid_response"
  | "unsupported_method"
  | "chain_mismatch"
  | "invalid_address"
  | "invalid_params"
  | "contract_error"
  | "unsupported_chain"
  | "unconfigured"
  | "aborted"
  | "unknown";

export interface RpcErrorInfo {
  kind: RpcErrorKind;
  message: string;
}

export interface RpcAttempt {
  source: EndpointSource;
  host: string;
}

export interface RpcSettings {
  strategy: RpcStrategy;
  provider: ProviderId;
  /** Held in React state only. Never persisted, logged or put in a URL. */
  apiKey: string;
  /** Per-chain endpoints (custom RPC URLs, or chain-specific QuickNode URLs). */
  perChainUrls: Record<number, string>;
}

export interface ConnectionTestResult {
  chainId: number;
  ok: boolean;
  source?: EndpointSource;
  host?: string;
  latencyMs?: number;
  error?: RpcErrorInfo;
  checkedAt: number;
}

export const DEFAULT_RPC_SETTINGS: RpcSettings = {
  strategy: "free-first",
  provider: "alchemy",
  apiKey: "",
  perChainUrls: {},
};
