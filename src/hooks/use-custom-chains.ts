"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { customChainToDefinition } from "@/config/chains";
import type { ChainDefinition, CustomChainRecord } from "@/types/chain";
import { readStorage, STORAGE_KEYS, writeStorage } from "@/lib/utils/storage";
import {
  sanitizeCustomChains,
  validateCustomChainRecord,
} from "@/lib/validation/custom-chain";

export type AddCustomChainResult =
  | { ok: true; chainId: number }
  | { ok: false; message: string };

export interface CustomChainsApi {
  records: CustomChainRecord[];
  chains: ChainDefinition[];
  addChain: (input: CustomChainRecord) => AddCustomChainResult;
  updateChain: (
    originalId: number,
    input: CustomChainRecord,
  ) => AddCustomChainResult;
  removeChain: (chainId: number) => void;
}

export function useCustomChains(): CustomChainsApi {
  const [records, setRecords] = useState<CustomChainRecord[]>(() =>
    sanitizeCustomChains(readStorage<unknown>(STORAGE_KEYS.customChains, null)),
  );

  useEffect(() => {
    writeStorage(STORAGE_KEYS.customChains, records);
  }, [records]);

  const chains = useMemo(
    () => records.map(customChainToDefinition),
    [records],
  );

  const addChain = useCallback(
    (input: CustomChainRecord): AddCustomChainResult => {
      const validated = validateCustomChainRecord(input, {
        existingCustomIds: records.map((record) => record.id),
        editingId: null,
      });
      if (!validated.ok) return validated;
      const value = validated.value;
      setRecords((previous) => [...previous, value]);
      return { ok: true, chainId: value.id };
    },
    [records],
  );

  const updateChain = useCallback(
    (originalId: number, input: CustomChainRecord): AddCustomChainResult => {
      if (!records.some((record) => record.id === originalId)) {
        return { ok: false, message: "That custom network no longer exists." };
      }
      const validated = validateCustomChainRecord(input, {
        existingCustomIds: records.map((record) => record.id),
        editingId: originalId,
      });
      if (!validated.ok) return validated;
      const value = validated.value;
      setRecords((previous) =>
        previous.map((record) =>
          record.id === originalId ? value : record,
        ),
      );
      return { ok: true, chainId: value.id };
    },
    [records],
  );

  const removeChain = useCallback((chainId: number) => {
    setRecords((previous) =>
      previous.filter((record) => record.id !== chainId),
    );
  }, []);

  return { records, chains, addChain, updateChain, removeChain };
}
