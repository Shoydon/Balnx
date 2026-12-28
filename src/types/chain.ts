export type ChainKind = "mainnet" | "testnet";

export type ChainFamily =
  | "ethereum"
  | "base"
  | "arbitrum"
  | "optimism"
  | "polygon"
  | "avalanche";

export interface NativeCurrency {
  name: string;
  symbol: string;
  decimals: number;
}

export interface ChainDefinition {
  id: number;
  key: string;
  name: string;
  shortName: string;
  family: ChainFamily;
  kind: ChainKind;
  nativeCurrency: NativeCurrency;
  /** Public RPC endpoints, ordered by preference. */
  rpcUrls: string[];
  blockExplorerUrl: string;
  /** Self-hosted brand mark; falls back to a geometric glyph if missing or failing. */
  logoUrl?: string;
}
