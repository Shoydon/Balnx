"use client";

import { useCallback, useEffect, useState } from "react";
import { getAddress, isAddress, type Address } from "viem";

import { isSupportedChainId } from "@/config/chains";
import { isCuratedToken } from "@/config/tokens";
import type { ChainDefinition } from "@/types/chain";
import { readStorage, STORAGE_KEYS, writeStorage } from "@/lib/utils/storage";

export type ManualTokenMap = Record<number, Address[]>;

export type AddManualTokenResult =
  | { ok: true }
  | { ok: false; message: string };

function sanitize(
  input: unknown,
  extraChains: readonly ChainDefinition[],
): ManualTokenMap {
  const map: ManualTokenMap = {};
  if (!input || typeof input !== "object") return map;

  for (const [key, list] of Object.entries(input as Record<string, unknown>)) {
    const chainId = Number(key);
    if (
      !Number.isInteger(chainId) ||
      !isSupportedChainId(chainId, extraChains) ||
      !Array.isArray(list)
    ) {
      continue;
    }
    const seen = new Set<string>();
    const addresses: Address[] = [];
    for (const item of list) {
      if (typeof item !== "string" || !isAddress(item, { strict: false })) continue;
      const normalized = getAddress(item.toLowerCase());
      const lower = normalized.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);
      addresses.push(normalized);
    }
    if (addresses.length > 0) map[chainId] = addresses;
  }

  return map;
}

export interface ManualTokensApi {
  byChain: ManualTokenMap;
  addToken: (chainId: number, addressInput: string) => AddManualTokenResult;
  removeToken: (chainId: number, address: Address) => void;
  clearChain: (chainId: number) => void;
  migrateChainId: (fromId: number, toId: number) => void;
}

export function useManualTokens(
  customChains: readonly ChainDefinition[] = [],
): ManualTokensApi {
  const [byChain, setByChain] = useState<ManualTokenMap>(() =>
    sanitize(readStorage<unknown>(STORAGE_KEYS.manualTokens, null), customChains),
  );

  useEffect(() => {
    writeStorage(STORAGE_KEYS.manualTokens, byChain);
  }, [byChain]);

  const addToken = useCallback(
    (chainId: number, addressInput: string): AddManualTokenResult => {
      if (!isSupportedChainId(chainId, customChains)) {
        return { ok: false, message: "That network is not supported." };
      }
      const trimmed = addressInput.trim();
      if (!isAddress(trimmed, { strict: false })) {
        return {
          ok: false,
          message: "Enter a valid token contract address (0x… 40 hex characters).",
        };
      }
      const normalized = getAddress(trimmed.toLowerCase());
      if (isCuratedToken(chainId, normalized)) {
        return {
          ok: false,
          message: "This token is already in the curated list for that network.",
        };
      }
      const existing = byChain[chainId] ?? [];
      if (
        existing.some(
          (item) => item.toLowerCase() === normalized.toLowerCase(),
        )
      ) {
        return {
          ok: false,
          message: "This token has already been imported for that network.",
        };
      }
      setByChain((previous) => ({
        ...previous,
        [chainId]: [...(previous[chainId] ?? []), normalized],
      }));
      return { ok: true };
    },
    [byChain, customChains],
  );

  const removeToken = useCallback((chainId: number, address: Address) => {
    setByChain((previous) => {
      const existing = previous[chainId];
      if (!existing) return previous;
      const remaining = existing.filter(
        (item) => item.toLowerCase() !== address.toLowerCase(),
      );
      const next = { ...previous };
      if (remaining.length === 0) delete next[chainId];
      else next[chainId] = remaining;
      return next;
    });
  }, []);

  const clearChain = useCallback((chainId: number) => {
    setByChain((previous) => {
      if (!previous[chainId]) return previous;
      const next = { ...previous };
      delete next[chainId];
      return next;
    });
  }, []);

  const migrateChainId = useCallback((fromId: number, toId: number) => {
    if (fromId === toId) return;
    setByChain((previous) => {
      const fromList = previous[fromId];
      if (!fromList) return previous;
      const merged: Address[] = [];
      const seen = new Set<string>();
      for (const address of [...(previous[toId] ?? []), ...fromList]) {
        const key = address.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        merged.push(address);
      }
      const next = { ...previous };
      delete next[fromId];
      if (merged.length > 0) next[toId] = merged;
      return next;
    });
  }, []);

  return { byChain, addToken, removeToken, clearChain, migrateChainId };
}
