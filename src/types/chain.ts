export type ChainKind = "mainnet" | "testnet" | "custom";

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
  /** Built-in network family; custom networks have no family logo. */
  family?: ChainFamily;
  kind: ChainKind;
  nativeCurrency: NativeCurrency;
  /** Public RPC endpoints, ordered by preference. */
  rpcUrls: string[];
  blockExplorerUrl: string;
  /** Self-hosted brand mark; falls back to a geometric glyph if missing or failing. */
  logoUrl?: string;
}

/** User-defined EVM network, persisted in localStorage. */
export interface CustomChainRecord {
  id: number;
  name: string;
  rpcUrls: string[];
  blockExplorerUrl: string;
  nativeCurrency: NativeCurrency;
}

export type CustomChainSaveResult =
  | { ok: true }
  | { ok: false; message: string };

export interface CustomChainActions {
  add: (input: CustomChainRecord) => CustomChainSaveResult;
  update: (originalId: number, input: CustomChainRecord) => CustomChainSaveResult;
  remove: (chainId: number) => void;
}
