import type { ProviderId, RpcSettings } from "@/types/rpc";

export interface RpcProviderDefinition {
  id: ProviderId;
  name: string;
  description: string;
  docsUrl: string;
  keyRequired: boolean;
  keyLabel: string;
  keyPlaceholder: string;
  keyHelp: string;
  /** Whether the provider builds per-chain URLs from an API key. */
  generatesUrls: boolean;
  /** Whether endpoints are entered per chain (QuickNode, Custom URL). */
  usesPerChainUrls: boolean;
  supportsChain: (chainId: number) => boolean;
  buildUrl?: (chainId: number, apiKey: string) => string | null;
}

const ALCHEMY_NETWORKS: Record<number, string> = {
  1: "eth-mainnet",
  8453: "base-mainnet",
  42161: "arb-mainnet",
  10: "opt-mainnet",
  137: "polygon-mainnet",
  43114: "avax-mainnet",
  11155111: "eth-sepolia",
  84532: "base-sepolia",
  421614: "arb-sepolia",
  11155420: "opt-sepolia",
  80002: "polygon-amoy",
  43113: "avax-fuji",
};

const INFURA_NETWORKS: Record<number, string> = {
  1: "mainnet",
  8453: "base-mainnet",
  42161: "arbitrum-mainnet",
  10: "optimism-mainnet",
  137: "polygon-mainnet",
  43114: "avalanche-mainnet",
  11155111: "sepolia",
  84532: "base-sepolia",
  421614: "arbitrum-sepolia",
  11155420: "optimism-sepolia",
  80002: "polygon-amoy",
  43113: "avalanche-fuji",
};

const ANKR_NETWORKS: Record<number, string> = {
  1: "eth",
  8453: "base",
  42161: "arbitrum",
  10: "optimism",
  137: "polygon",
  43114: "avalanche",
  11155111: "eth_sepolia",
  84532: "base_sepolia",
  421614: "arbitrum_sepolia",
  11155420: "optimism_sepolia",
  43113: "avalanche_fuji",
};

function encodeKey(apiKey: string): string {
  return encodeURIComponent(apiKey.trim());
}

export const PROVIDERS: Record<ProviderId, RpcProviderDefinition> = {
  alchemy: {
    id: "alchemy",
    name: "Alchemy",
    description:
      "Generates a dedicated endpoint for every supported chain from one API key.",
    docsUrl: "https://www.alchemy.com/docs/reference/ethereum-api-quickstart",
    keyRequired: true,
    keyLabel: "Alchemy API key",
    keyPlaceholder: "Paste your Alchemy API key",
    keyHelp: "Find it in your Alchemy dashboard under Apps → API key.",
    generatesUrls: true,
    usesPerChainUrls: false,
    supportsChain: (chainId) => chainId in ALCHEMY_NETWORKS,
    buildUrl: (chainId, apiKey) => {
      const network = ALCHEMY_NETWORKS[chainId];
      if (!network || !apiKey.trim()) return null;
      return `https://${network}.g.alchemy.com/v2/${encodeKey(apiKey)}`;
    },
  },
  infura: {
    id: "infura",
    name: "Infura",
    description:
      "Generates a dedicated endpoint for every supported chain from one API key.",
    docsUrl: "https://docs.metamask.io/services/reference/",
    keyRequired: true,
    keyLabel: "Infura API key",
    keyPlaceholder: "Paste your Infura API key",
    keyHelp: "Use the project ID from your Infura dashboard as the key.",
    generatesUrls: true,
    usesPerChainUrls: false,
    supportsChain: (chainId) => chainId in INFURA_NETWORKS,
    buildUrl: (chainId, apiKey) => {
      const network = INFURA_NETWORKS[chainId];
      if (!network || !apiKey.trim()) return null;
      return `https://${network}.infura.io/v3/${encodeKey(apiKey)}`;
    },
  },
  ankr: {
    id: "ankr",
    name: "Ankr",
    description:
      "Public and paid Ankr endpoints. API keys are appended to the chain URL.",
    docsUrl: "https://www.ankr.com/docs/rpc-service/",
    keyRequired: true,
    keyLabel: "Ankr API key",
    keyPlaceholder: "Paste your Ankr API key",
    keyHelp: "Create an API key in the Ankr dashboard. Amoy is not supported.",
    generatesUrls: true,
    usesPerChainUrls: false,
    supportsChain: (chainId) => chainId in ANKR_NETWORKS,
    buildUrl: (chainId, apiKey) => {
      const network = ANKR_NETWORKS[chainId];
      if (!network || !apiKey.trim()) return null;
      return `https://rpc.ankr.com/${network}/${encodeKey(apiKey)}`;
    },
  },
  quicknode: {
    id: "quicknode",
    name: "QuickNode",
    description:
      "QuickNode endpoints are chain-specific. Paste the full HTTP endpoint URL for each chain you use.",
    docsUrl: "https://www.quicknode.com/docs",
    keyRequired: false,
    keyLabel: "",
    keyPlaceholder: "",
    keyHelp: "",
    generatesUrls: false,
    usesPerChainUrls: true,
    supportsChain: () => true,
  },
  custom: {
    id: "custom",
    name: "Custom URLs",
    description:
      "Use your own RPC endpoints. Enter a URL for each chain you want to route to a paid/private RPC.",
    docsUrl: "",
    keyRequired: false,
    keyLabel: "",
    keyPlaceholder: "",
    keyHelp: "",
    generatesUrls: false,
    usesPerChainUrls: true,
    supportsChain: () => true,
  },
};

export const PROVIDER_LIST: RpcProviderDefinition[] = [
  PROVIDERS.alchemy,
  PROVIDERS.infura,
  PROVIDERS.quicknode,
  PROVIDERS.ankr,
  PROVIDERS.custom,
];

export function getProvider(id: ProviderId): RpcProviderDefinition {
  return PROVIDERS[id];
}

export interface PaidEndpoint {
  url: string;
  source: "paid-provider" | "per-chain";
}

/**
 * Resolves the paid/private endpoint for a chain.
 * Per-chain URLs always win; otherwise the active provider builds one from the key.
 */
export function resolvePaidEndpoint(
  chainId: number,
  settings: Pick<RpcSettings, "provider" | "apiKey" | "perChainUrls">,
): PaidEndpoint | null {
  const perChainUrl = settings.perChainUrls[chainId]?.trim();
  if (perChainUrl) {
    return { url: perChainUrl, source: "per-chain" };
  }

  const provider = PROVIDERS[settings.provider];
  if (!provider.generatesUrls) return null;

  const url = provider.buildUrl?.(chainId, settings.apiKey);
  if (!url) return null;

  return { url, source: "paid-provider" };
}

/** Describes which selected chains have a usable paid endpoint configured. */
export function getPaidEndpointStatus(
  chainIds: number[],
  settings: Pick<RpcSettings, "provider" | "apiKey" | "perChainUrls">,
): Record<number, boolean> {
  const status: Record<number, boolean> = {};
  for (const chainId of chainIds) {
    status[chainId] = resolvePaidEndpoint(chainId, settings) !== null;
  }
  return status;
}
