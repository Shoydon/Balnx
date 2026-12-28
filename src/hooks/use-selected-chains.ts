"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  CHAINS,
  MAINNET_CHAINS,
  TESTNET_CHAINS,
  isSupportedChainId,
} from "@/config/chains";
import type { ChainDefinition } from "@/types/chain";
import { readStorage, STORAGE_KEYS, writeStorage } from "@/lib/utils/storage";

export const DEFAULT_SELECTED_CHAIN_IDS: number[] = [1, 8453, 42161];

function sanitizeStoredIds(input: unknown): number[] | null {
  if (!Array.isArray(input)) return null;
  const ids = new Set<number>();
  for (const item of input) {
    if (typeof item === "number" && isSupportedChainId(item)) {
      ids.add(item);
    }
  }
  return CHAINS.filter((chain) => ids.has(chain.id)).map((chain) => chain.id);
}

export interface SelectedChainsApi {
  selectedIds: number[];
  selectedChains: ChainDefinition[];
  selectedSet: Set<number>;
  isSelected: (chainId: number) => boolean;
  toggleChain: (chainId: number) => void;
  selectMainnets: () => void;
  selectTestnets: () => void;
  clear: () => void;
}

export function useSelectedChains(): SelectedChainsApi {
  const [selectedIds, setSelectedIds] = useState<number[]>(() => {
    const stored = readStorage<unknown>(STORAGE_KEYS.selectedChains, null);
    return sanitizeStoredIds(stored) ?? DEFAULT_SELECTED_CHAIN_IDS;
  });

  useEffect(() => {
    writeStorage(STORAGE_KEYS.selectedChains, selectedIds);
  }, [selectedIds]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const selectedChains = useMemo(
    () => CHAINS.filter((chain) => selectedSet.has(chain.id)),
    [selectedSet],
  );

  const isSelected = useCallback(
    (chainId: number) => selectedSet.has(chainId),
    [selectedSet],
  );

  const toggleChain = useCallback((chainId: number) => {
    if (!isSupportedChainId(chainId)) return;
    setSelectedIds((previous) => {
      const has = previous.includes(chainId);
      const nextSet = new Set(previous);
      if (has) nextSet.delete(chainId);
      else nextSet.add(chainId);
      return CHAINS.filter((chain) => nextSet.has(chain.id)).map(
        (chain) => chain.id,
      );
    });
  }, []);

  const selectMainnets = useCallback(() => {
    setSelectedIds((previous) => {
      const nextSet = new Set(previous);
      for (const chain of MAINNET_CHAINS) nextSet.add(chain.id);
      return CHAINS.filter((chain) => nextSet.has(chain.id)).map(
        (chain) => chain.id,
      );
    });
  }, []);

  const selectTestnets = useCallback(() => {
    setSelectedIds((previous) => {
      const nextSet = new Set(previous);
      for (const chain of TESTNET_CHAINS) nextSet.add(chain.id);
      return CHAINS.filter((chain) => nextSet.has(chain.id)).map(
        (chain) => chain.id,
      );
    });
  }, []);

  const clear = useCallback(() => {
    setSelectedIds([]);
  }, []);

  return {
    selectedIds,
    selectedChains,
    selectedSet,
    isSelected,
    toggleChain,
    selectMainnets,
    selectTestnets,
    clear,
  };
}
