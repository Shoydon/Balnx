import { getAddress, type Address } from "viem";

import { getCuratedTokens } from "@/config/tokens";
import type { ChainDefinition } from "@/types/chain";
import type { ChainPortfolioResult } from "@/types/portfolio";
import type { RpcSettings } from "@/types/rpc";
import type { Erc20ReadRequest } from "@/lib/viem/erc20";
import { fetchErc20Holdings } from "@/lib/viem/erc20";
import { fetchNativeBalance } from "@/lib/viem/balance";
import { createRpcRouter } from "@/lib/viem/rpc-router";
import { Semaphore } from "@/lib/utils/concurrency";

/** At most 4 chains fetch at once; extra chains queue briefly. */
const chainFetchSemaphore = new Semaphore(4);

export interface FetchChainPortfolioParams {
  chain: ChainDefinition;
  address: Address;
  settings: RpcSettings;
  manualTokens: Address[];
  signal?: AbortSignal;
}

export function buildErc20Requests(
  chainId: number,
  manualTokens: Address[],
): Erc20ReadRequest[] {
  const requests: Erc20ReadRequest[] = [];
  const seen = new Set<string>();

  for (const token of getCuratedTokens(chainId)) {
    const key = token.address.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    requests.push({
      chainId,
      address: token.address,
      source: "curated",
      fallback: {
        name: token.name,
        symbol: token.symbol,
        decimals: token.decimals,
      },
    });
  }

  for (const raw of manualTokens) {
    let normalized: Address;
    try {
      normalized = getAddress(raw);
    } catch {
      continue;
    }
    const key = normalized.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    requests.push({ chainId, address: normalized, source: "manual" });
  }

  return requests;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException("The operation was aborted.", "AbortError");
  }
}

/**
 * Fetches the native balance and ERC-20 holdings for one chain.
 * All routing decisions live in the router service; failures are thrown as
 * RpcRouterError (sanitized) so the query layer can show per-chain errors.
 */
export async function fetchChainPortfolio(
  params: FetchChainPortfolioParams,
): Promise<ChainPortfolioResult> {
  throwIfAborted(params.signal);

  return chainFetchSemaphore.run(async () => {
    throwIfAborted(params.signal);

    const router = createRpcRouter(params.settings, {
      signal: params.signal,
      chains: [params.chain],
    });
    const startedAt = performance.now();
    const requests = buildErc20Requests(params.chain.id, params.manualTokens);

    const outcome = await router.executeWithFallback(
      params.chain.id,
      async (client) => {
        const native = await fetchNativeBalance(client, params.chain, params.address);
        throwIfAborted(params.signal);
        const tokens = await fetchErc20Holdings({
          client,
          holder: params.address,
          requests,
        });
        return { native, tokens };
      },
    );

    return {
      chainId: params.chain.id,
      address: params.address,
      native: outcome.value.native,
      tokens: outcome.value.tokens.holdings,
      tokenErrors: outcome.value.tokens.errors,
      endpointSource: outcome.endpoint.source,
      endpointHost: outcome.endpoint.host,
      fallbackUsed: outcome.fallbackUsed,
      attempts: outcome.attempts,
      fetchedAt: Date.now(),
      latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  });
}
