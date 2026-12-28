"use client";

import { useCallback, useState } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import type { Address } from "viem";

import type { ChainDefinition } from "@/types/chain";
import type {
  ChainFailure,
  ChainPortfolioResult,
  HoldingRow,
  PortfolioStatus,
} from "@/types/portfolio";
import type { RpcSettings } from "@/types/rpc";
import type { TokenReadError } from "@/types/token";
import type { ManualTokenMap } from "@/hooks/use-manual-tokens";
import { fetchChainPortfolio } from "@/lib/portfolio/fetch-chain";
import { buildHoldingRows } from "@/lib/portfolio/holdings";
import { RpcRouterError, classifyRpcError } from "@/lib/viem/errors";
import { isAbortError } from "@/lib/utils/concurrency";

export const CHAIN_QUERY_ROOT = "chain-portfolio";

export interface ChainState {
  chain: ChainDefinition;
  data?: ChainPortfolioResult;
  error?: ChainFailure;
  isLoading: boolean;
  isFetching: boolean;
}

export interface UsePortfolioOptions {
  address: Address | null;
  addressStatus: "empty" | "invalid" | "valid";
  selectedChains: ChainDefinition[];
  rpcSettings: RpcSettings;
  rpcSignature: string;
  manualTokensByChain: ManualTokenMap;
  /** Fetching pauses while the RPC settings panel is open. */
  paused: boolean;
  /** 0 disables auto-refresh. */
  autoRefreshMs: number;
}

export interface UsePortfolioResult {
  status: PortfolioStatus;
  chainStates: ChainState[];
  holdings: HoldingRow[];
  tokenErrors: TokenReadError[];
  successCount: number;
  failureCount: number;
  tokenCount: number;
  lastRefreshedAt: number | null;
  isFetching: boolean;
  hasRequested: boolean;
  canFetch: boolean;
  fetchBalances: () => void;
  refetchChain: (chainId: number) => void;
}

function chainDefinitionSignature(chain: ChainDefinition): string {
  const seed = [
    chain.id,
    chain.name,
    chain.kind,
    chain.nativeCurrency.name,
    chain.nativeCurrency.symbol,
    chain.nativeCurrency.decimals,
    chain.blockExplorerUrl,
    chain.rpcUrls.join("\n"),
  ].join("|");
  let hash = 0x811c9dc5;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function failureFromError(chainId: number, error: unknown): ChainFailure {
  if (error instanceof RpcRouterError) {
    return {
      chainId,
      error: { kind: error.kind, message: error.message },
      attempts: error.attempts,
      fetchedAt: Date.now(),
    };
  }
  if (isAbortError(error)) {
    return {
      chainId,
      error: { kind: "aborted", message: "The request was canceled." },
      attempts: [],
      fetchedAt: Date.now(),
    };
  }
  const info = classifyRpcError(error);
  return {
    chainId,
    error: info,
    attempts: [],
    fetchedAt: Date.now(),
  };
}

export function usePortfolio(options: UsePortfolioOptions): UsePortfolioResult {
  const {
    address,
    addressStatus,
    selectedChains,
    rpcSettings,
    rpcSignature,
    manualTokensByChain,
    paused,
    autoRefreshMs,
  } = options;

  const queryClient = useQueryClient();
  const [requestedAddress, setRequestedAddress] = useState<Address | null>(
    null,
  );
  const hasRequested = address !== null && requestedAddress === address;

  const isEnabled =
    hasRequested && !paused && Boolean(address) && selectedChains.length > 0;

  const queries = useQueries({
    queries: selectedChains.map((chain) => {
      const manualTokens = manualTokensByChain[chain.id] ?? [];
      const manualSignature = manualTokens.join(",").toLowerCase();

      return {
        queryKey: [
          CHAIN_QUERY_ROOT,
          chain.id,
          chainDefinitionSignature(chain),
          address,
          rpcSignature,
          manualSignature,
        ] as const,
        queryFn: async ({ signal }: { signal: AbortSignal }) => {
          if (!address) {
            throw new Error("A wallet address is required to fetch balances.");
          }
          return fetchChainPortfolio({
            chain,
            address,
            settings: rpcSettings,
            manualTokens,
            signal,
          });
        },
        enabled: isEnabled,
        staleTime: 60_000,
        gcTime: 10 * 60_000,
        retry: false,
        refetchOnWindowFocus: false,
        refetchInterval:
          isEnabled && autoRefreshMs > 0 ? autoRefreshMs : false,
      };
    }),
  });

  const chainStates: ChainState[] = selectedChains.map((chain, index) => {
    const query = queries[index];
    if (!query) {
      return { chain, isLoading: false, isFetching: false };
    }
    return {
      chain,
      data: query.data,
      error: query.error ? failureFromError(chain.id, query.error) : undefined,
      isLoading: query.isLoading && isEnabled,
      isFetching: query.isFetching && isEnabled,
    };
  });

  const successStates = chainStates.filter(
    (state) => state.data && !state.error,
  );
  const failedStates = chainStates.filter((state) => Boolean(state.error));
  const anyActive = chainStates.some(
    (state) => state.isFetching || state.isLoading,
  );

  let status: PortfolioStatus;
  if (addressStatus === "empty") {
    status = "no-address";
  } else if (addressStatus === "invalid") {
    status = "invalid-address";
  } else if (selectedChains.length === 0) {
    status = "no-chains";
  } else if (!hasRequested) {
    status = "ready";
  } else if (anyActive) {
    status = "loading";
  } else if (failedStates.length === selectedChains.length) {
    status = "all-failed";
  } else if (successStates.length === 0) {
    status = "loading";
  } else if (failedStates.length === 0) {
    status = "success";
  } else {
    status = "partial";
  }

  const resultsWithData: ChainPortfolioResult[] = chainStates.flatMap((state) =>
    state.data ? [state.data] : [],
  );

  const holdings: HoldingRow[] = buildHoldingRows(resultsWithData);

  const tokenErrors: TokenReadError[] = resultsWithData.flatMap(
    (result) => result.tokenErrors,
  );

  let tokenCount = 0;
  let lastRefreshedAt: number | null = null;
  for (const result of resultsWithData) {
    tokenCount += result.tokens.filter((token) => token.balance > 0n).length;
    if (lastRefreshedAt === null || result.fetchedAt > lastRefreshedAt) {
      lastRefreshedAt = result.fetchedAt;
    }
  }

  const fetchBalances = useCallback(() => {
    if (!address || selectedChains.length === 0) return;
    if (!hasRequested) {
      setRequestedAddress(address);
      return;
    }
    void queryClient.refetchQueries({
      queryKey: [CHAIN_QUERY_ROOT],
      type: "active",
    });
  }, [address, selectedChains.length, hasRequested, queryClient]);

  const refetchChain = useCallback(
    (chainId: number) => {
      const index = selectedChains.findIndex((chain) => chain.id === chainId);
      if (index === -1) return;
      const query = queries[index];
      if (query) void query.refetch();
    },
    [queries, selectedChains],
  );

  return {
    status,
    chainStates,
    holdings,
    tokenErrors,
    successCount: successStates.length,
    failureCount: failedStates.length,
    tokenCount,
    lastRefreshedAt,
    isFetching: anyActive,
    hasRequested,
    canFetch: Boolean(address) && selectedChains.length > 0,
    fetchBalances,
    refetchChain,
  };
}
