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

function sanitizeStoredIds(
  input: unknown,
  allChains: readonly ChainDefinition[],
): number[] | null {
  if (!Array.isArray(input)) return null;
  const ids = new Set<number>();
  for (const item of input) {
    if (typeof item === "number" && Number.isInteger(item)) {
      ids.add(item);
    }
  }
  return allChains.filter((chain) => ids.has(chain.id)).map((chain) => chain.id);
}

export interface SelectedChainsApi {
  selectedIds: number[];
  selectedChains: ChainDefinition[];
  selectedSet: Set<number>;
  isSelected: (chainId: number) => boolean;
  toggleChain: (chainId: number) => void;
  selectChain: (chainId: number) => void;
  deselectChain: (chainId: number) => void;
  replaceChainId: (fromId: number, toId: number) => void;
  selectMainnets: () => void;
  selectTestnets: () => void;
  selectCustom: () => void;
  clear: () => void;
}

export function useSelectedChains(
  customChains: readonly ChainDefinition[] = [],
): SelectedChainsApi {
  const allChains = useMemo(
    () => [...CHAINS, ...customChains],
    [customChains],
  );

  const [selectedIds, setSelectedIds] = useState<number[]>(() => {
    const stored = readStorage<unknown>(STORAGE_KEYS.selectedChains, null);
    return (
      sanitizeStoredIds(stored, [...CHAINS, ...customChains]) ??
      DEFAULT_SELECTED_CHAIN_IDS
    );
  });

  useEffect(() => {
    writeStorage(STORAGE_KEYS.selectedChains, selectedIds);
  }, [selectedIds]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const selectedChains = useMemo(
    () => allChains.filter((chain) => selectedSet.has(chain.id)),
    [allChains, selectedSet],
  );

  const isSelected = useCallback(
    (chainId: number) => selectedSet.has(chainId),
    [selectedSet],
  );

  const toggleChain = useCallback(
    (chainId: number) => {
      if (!isSupportedChainId(chainId, customChains)) return;
      setSelectedIds((previous) => {
        const has = previous.includes(chainId);
        const nextSet = new Set(previous);
        if (has) nextSet.delete(chainId);
        else nextSet.add(chainId);
        return allChains
          .filter((chain) => nextSet.has(chain.id))
          .map((chain) => chain.id);
      });
    },
    [allChains, customChains],
  );

  const selectChain = useCallback((chainId: number) => {
    if (!Number.isInteger(chainId) || chainId <= 0) return;
    setSelectedIds((previous) => {
      if (previous.includes(chainId)) return previous;
      return [...previous, chainId];
    });
  }, []);

  const deselectChain = useCallback((chainId: number) => {
    setSelectedIds((previous) =>
      previous.includes(chainId)
        ? previous.filter((id) => id !== chainId)
        : previous,
    );
  }, []);

  const replaceChainId = useCallback((fromId: number, toId: number) => {
    if (fromId === toId) return;
    setSelectedIds((previous) => {
      if (!previous.includes(fromId)) return previous;
      const mapped = previous.map((id) => (id === fromId ? toId : id));
      return Array.from(new Set(mapped));
    });
  }, []);

  const selectMainnets = useCallback(() => {
    setSelectedIds((previous) => {
      const nextSet = new Set(previous);
      for (const chain of MAINNET_CHAINS) nextSet.add(chain.id);
      return allChains
        .filter((chain) => nextSet.has(chain.id))
        .map((chain) => chain.id);
    });
  }, [allChains]);

  const selectTestnets = useCallback(() => {
    setSelectedIds((previous) => {
      const nextSet = new Set(previous);
      for (const chain of TESTNET_CHAINS) nextSet.add(chain.id);
      return allChains
        .filter((chain) => nextSet.has(chain.id))
        .map((chain) => chain.id);
    });
  }, [allChains]);

  const selectCustom = useCallback(() => {
    setSelectedIds((previous) => {
      const nextSet = new Set(previous);
      for (const chain of customChains) nextSet.add(chain.id);
      return allChains
        .filter((chain) => nextSet.has(chain.id))
        .map((chain) => chain.id);
    });
  }, [allChains, customChains]);

  const clear = useCallback(() => {
    setSelectedIds([]);
  }, []);

  return {
    selectedIds,
    selectedChains,
    selectedSet,
    isSelected,
    toggleChain,
    selectChain,
    deselectChain,
    replaceChainId,
    selectMainnets,
    selectTestnets,
    selectCustom,
    clear,
  };
}
