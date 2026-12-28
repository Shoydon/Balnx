import type { ChainDefinition, CustomChainRecord } from "@/types/chain";
import {
  BASE_LOGO_URL,
  trustWalletChainLogo,
} from "@/config/logo-sources";

export const MULTICALL3_ADDRESS =
  "0xcA11bde05977b3631167028862bE2a173976CA11" as const;

/**
 * Public RPC endpoints below were verified with eth_chainId at build time.
 * Order matters: the RPC router tries them in this order in free-first mode.
 */
export const MAINNET_CHAINS: ChainDefinition[] = [
  {
    id: 1,
    key: "ethereum",
    logoUrl: trustWalletChainLogo("ethereum"),
    name: "Ethereum",
    shortName: "Ethereum",
    family: "ethereum",
    kind: "mainnet",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: [
      "https://ethereum-rpc.publicnode.com",
      "https://ethereum.drpc.org",
    ],
    blockExplorerUrl: "https://etherscan.io",
  },
  {
    id: 8453,
    key: "base",
    logoUrl: BASE_LOGO_URL,
    name: "Base",
    shortName: "Base",
    family: "base",
    kind: "mainnet",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: [
      "https://mainnet.base.org",
      "https://base-rpc.publicnode.com",
    ],
    blockExplorerUrl: "https://basescan.org",
  },
  {
    id: 42161,
    key: "arbitrum",
    logoUrl: trustWalletChainLogo("arbitrum"),
    name: "Arbitrum One",
    shortName: "Arbitrum",
    family: "arbitrum",
    kind: "mainnet",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: [
      "https://arb1.arbitrum.io/rpc",
      "https://arbitrum-one-rpc.publicnode.com",
    ],
    blockExplorerUrl: "https://arbiscan.io",
  },
  {
    id: 10,
    key: "optimism",
    logoUrl: trustWalletChainLogo("optimism"),
    name: "Optimism",
    shortName: "Optimism",
    family: "optimism",
    kind: "mainnet",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: [
      "https://mainnet.optimism.io",
      "https://optimism-rpc.publicnode.com",
    ],
    blockExplorerUrl: "https://optimistic.etherscan.io",
  },
  {
    id: 137,
    key: "polygon",
    logoUrl: trustWalletChainLogo("polygon"),
    name: "Polygon",
    shortName: "Polygon",
    family: "polygon",
    kind: "mainnet",
    nativeCurrency: { name: "POL", symbol: "POL", decimals: 18 },
    rpcUrls: [
      "https://polygon-bor-rpc.publicnode.com",
      "https://polygon.drpc.org",
    ],
    blockExplorerUrl: "https://polygonscan.com",
  },
  {
    id: 43114,
    key: "avalanche",
    logoUrl: trustWalletChainLogo("avalanchec"),
    name: "Avalanche C-Chain",
    shortName: "Avalanche",
    family: "avalanche",
    kind: "mainnet",
    nativeCurrency: { name: "Avalanche", symbol: "AVAX", decimals: 18 },
    rpcUrls: [
      "https://api.avax.network/ext/bc/C/rpc",
      "https://avalanche-c-chain-rpc.publicnode.com",
    ],
    blockExplorerUrl: "https://snowtrace.io",
  },
];

export const TESTNET_CHAINS: ChainDefinition[] = [
  {
    id: 11155111,
    key: "sepolia",
    logoUrl: trustWalletChainLogo("ethereum"),
    name: "Ethereum Sepolia",
    shortName: "Sepolia",
    family: "ethereum",
    kind: "testnet",
    nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: [
      "https://ethereum-sepolia-rpc.publicnode.com",
      "https://sepolia.drpc.org",
    ],
    blockExplorerUrl: "https://sepolia.etherscan.io",
  },
  {
    id: 84532,
    key: "base-sepolia",
    logoUrl: BASE_LOGO_URL,
    name: "Base Sepolia",
    shortName: "Base Sepolia",
    family: "base",
    kind: "testnet",
    nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: [
      "https://sepolia.base.org",
      "https://base-sepolia-rpc.publicnode.com",
    ],
    blockExplorerUrl: "https://sepolia.basescan.org",
  },
  {
    id: 421614,
    key: "arbitrum-sepolia",
    logoUrl: trustWalletChainLogo("arbitrum"),
    name: "Arbitrum Sepolia",
    shortName: "Arbitrum Sepolia",
    family: "arbitrum",
    kind: "testnet",
    nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: [
      "https://sepolia-rollup.arbitrum.io/rpc",
      "https://arbitrum-sepolia-rpc.publicnode.com",
    ],
    blockExplorerUrl: "https://sepolia.arbiscan.io",
  },
  {
    id: 11155420,
    key: "optimism-sepolia",
    logoUrl: trustWalletChainLogo("optimism"),
    name: "OP Sepolia",
    shortName: "OP Sepolia",
    family: "optimism",
    kind: "testnet",
    nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: [
      "https://sepolia.optimism.io",
      "https://optimism-sepolia-rpc.publicnode.com",
    ],
    blockExplorerUrl: "https://sepolia-optimism.etherscan.io",
  },
  {
    id: 80002,
    key: "polygon-amoy",
    logoUrl: trustWalletChainLogo("polygon"),
    name: "Polygon Amoy",
    shortName: "Amoy",
    family: "polygon",
    kind: "testnet",
    nativeCurrency: { name: "POL", symbol: "POL", decimals: 18 },
    rpcUrls: [
      "https://polygon-amoy-bor-rpc.publicnode.com",
      "https://80002.rpc.thirdweb.com",
    ],
    blockExplorerUrl: "https://amoy.polygonscan.com",
  },
  {
    id: 43113,
    key: "avalanche-fuji",
    logoUrl: trustWalletChainLogo("avalanchec"),
    name: "Avalanche Fuji",
    shortName: "Fuji",
    family: "avalanche",
    kind: "testnet",
    nativeCurrency: { name: "Avalanche", symbol: "AVAX", decimals: 18 },
    rpcUrls: [
      "https://api.avax-test.network/ext/bc/C/rpc",
      "https://avalanche-fuji-c-chain-rpc.publicnode.com",
    ],
    blockExplorerUrl: "https://testnet.snowtrace.io",
  },
];

export const CHAINS: ChainDefinition[] = [...MAINNET_CHAINS, ...TESTNET_CHAINS];

const CHAIN_BY_ID = new Map<number, ChainDefinition>(
  CHAINS.map((chain) => [chain.id, chain]),
);

export function getChainById(chainId: number): ChainDefinition | undefined {
  return CHAIN_BY_ID.get(chainId);
}

export function resolveChainById(
  chainId: number,
  extraChains: readonly ChainDefinition[] = [],
): ChainDefinition | undefined {
  return (
    CHAIN_BY_ID.get(chainId) ??
    extraChains.find((chain) => chain.id === chainId)
  );
}

export function isSupportedChainId(
  chainId: number,
  extraChains: readonly ChainDefinition[] = [],
): boolean {
  return (
    CHAIN_BY_ID.has(chainId) ||
    extraChains.some((chain) => chain.id === chainId)
  );
}

export function customChainToDefinition(
  record: CustomChainRecord,
): ChainDefinition {
  return {
    id: record.id,
    key: `custom-${record.id}`,
    name: record.name,
    shortName: record.name,
    kind: "custom",
    nativeCurrency: record.nativeCurrency,
    rpcUrls: record.rpcUrls,
    blockExplorerUrl: record.blockExplorerUrl,
  };
}

export function getExplorerAddressUrl(
  chain: ChainDefinition,
  address: string,
): string {
  return `${chain.blockExplorerUrl}/address/${address}`;
}

export function getExplorerTokenUrl(
  chain: ChainDefinition,
  tokenAddress: string,
): string {
  return `${chain.blockExplorerUrl}/token/${tokenAddress}`;
}
