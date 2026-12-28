import type { Address } from "viem";

import type {
  EndpointSource,
  RpcAttempt,
  RpcErrorInfo,
} from "./rpc";
import type { TokenHolding, TokenReadError } from "./token";

export interface NativeHolding {
  name: string;
  symbol: string;
  decimals: number;
  balance: bigint;
  formattedBalance: string;
}

export interface ChainPortfolioResult {
  chainId: number;
  address: Address;
  native: NativeHolding;
  tokens: TokenHolding[];
  tokenErrors: TokenReadError[];
  endpointSource: EndpointSource;
  endpointHost: string;
  fallbackUsed: boolean;
  attempts: RpcAttempt[];
  fetchedAt: number;
  latencyMs: number;
}

export interface ChainFailure {
  chainId: number;
  error: RpcErrorInfo;
  attempts: RpcAttempt[];
  fetchedAt: number;
}

export interface HoldingRow {
  /** Stable id: `chainId:native` or `chainId:contract`. */
  id: string;
  chainId: number;
  type: "native" | "erc20";
  name: string;
  symbol: string;
  /** Undefined for native assets. */
  contractAddress?: Address;
  decimals: number;
  balance: bigint;
  formattedBalance: string;
  /** Approximate whole-token amount used only for client-side sorting. */
  approximateAmount: number;
  source?: "curated" | "manual";
}

export type PortfolioStatus =
  | "idle"
  | "no-address"
  | "invalid-address"
  | "no-chains"
  | "ready"
  | "loading"
  | "success"
  | "partial"
  | "all-failed";
