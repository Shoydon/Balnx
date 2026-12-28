import {
  createPublicClient,
  defineChain,
  http,
  type Chain,
  type PublicClient,
} from "viem";

import { MULTICALL3_ADDRESS } from "@/config/chains";
import type { ChainDefinition } from "@/types/chain";

/** Per-request transport timeout. */
export const RPC_REQUEST_TIMEOUT_MS = 12_000;

/** Pause before trying the next endpoint so public RPCs are not hammered. */
export const RPC_FALLBACK_BACKOFF_MS = 300;

const viemChainCache = new Map<number, Chain>();

export function toViemChain(chain: ChainDefinition): Chain {
  const cached = viemChainCache.get(chain.id);
  if (cached) return cached;

  const defined = defineChain({
    id: chain.id,
    name: chain.name,
    nativeCurrency: chain.nativeCurrency,
    rpcUrls: {
      default: { http: chain.rpcUrls },
    },
    blockExplorers: {
      default: { name: `${chain.name} Explorer`, url: chain.blockExplorerUrl },
    },
    contracts: {
      multicall3: { address: MULTICALL3_ADDRESS },
    },
    testnet: chain.kind === "testnet",
  });

  viemChainCache.set(chain.id, defined);
  return defined;
}

/**
 * Builds a fresh public client bound to one endpoint.
 * Clients are created per router instance so API keys never outlive the router.
 */
export function createClientForEndpoint(
  chain: ChainDefinition,
  rpcUrl: string,
): PublicClient {
  return createPublicClient({
    chain: toViemChain(chain),
    transport: http(rpcUrl, {
      timeout: RPC_REQUEST_TIMEOUT_MS,
      retryCount: 0,
    }),
  });
}
