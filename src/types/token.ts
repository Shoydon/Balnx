import type { Address } from "viem";

import type { RpcErrorKind } from "./rpc";

export type TokenSource = "curated" | "manual";

export interface CuratedToken {
  chainId: number;
  address: Address;
  name: string;
  symbol: string;
  decimals: number;
}

export interface TokenHolding {
  chainId: number;
  address: Address;
  name: string;
  symbol: string;
  decimals: number;
  balance: bigint;
  formattedBalance: string;
  source: TokenSource;
}

export interface TokenReadError {
  chainId: number;
  address: string;
  source: TokenSource;
  kind: RpcErrorKind;
  message: string;
}

export interface ManualTokenEntry {
  chainId: number;
  address: Address;
}
