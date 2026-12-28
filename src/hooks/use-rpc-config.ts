"use client";

import { useCallback, useMemo, useState } from "react";

import {
  DEFAULT_RPC_SETTINGS,
  type ProviderId,
  type RpcSettings,
  type RpcStrategy,
} from "@/types/rpc";
import {
  validateApiKey,
  validatePerChainUrls,
  validateRpcUrl,
} from "@/lib/validation/rpc-url";

function fnv1a(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

/**
 * A short fingerprint used in query keys. The API key itself never enters a
 * query key; only this hash does.
 */
export function rpcSettingsSignature(settings: RpcSettings): string {
  const perChain = Object.entries(settings.perChainUrls)
    .filter(([, url]) => url.trim().length > 0)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([chainId, url]) => `${chainId}=${url.trim()}`)
    .join("|");
  return fnv1a(
    `${settings.strategy}|${settings.provider}|${settings.apiKey.trim()}|${perChain}`,
  );
}

export interface RpcConfigApi {
  /** Raw settings for the settings panel (keeps invalid input visible). */
  settings: RpcSettings;
  /** Only valid, trimmed values — used for routing and fetching. */
  appliedSettings: RpcSettings;
  signature: string;
  perChainErrors: { chainId: number; message: string }[];
  apiKeyError: string | null;
  setStrategy: (strategy: RpcStrategy) => void;
  setProvider: (provider: ProviderId) => void;
  setApiKey: (apiKey: string) => void;
  setPerChainUrl: (chainId: number, url: string) => void;
  removePerChainUrl: (chainId: number) => void;
  migrateChainId: (fromId: number, toId: number) => void;
  reset: () => void;
}

export function useRpcConfig(): RpcConfigApi {
  // In-memory React state only. Nothing here is ever written to storage.
  const [settings, setSettings] = useState<RpcSettings>(() => ({
    ...DEFAULT_RPC_SETTINGS,
    perChainUrls: {},
  }));

  const setStrategy = useCallback((strategy: RpcStrategy) => {
    setSettings((prev) => ({ ...prev, strategy }));
  }, []);

  const setProvider = useCallback((provider: ProviderId) => {
    // Clearing the key avoids accidentally sending one provider's key to another.
    setSettings((prev) => ({
      ...prev,
      provider,
      apiKey: prev.provider === provider ? prev.apiKey : "",
    }));
  }, []);

  const setApiKey = useCallback((apiKey: string) => {
    setSettings((prev) => ({ ...prev, apiKey }));
  }, []);

  const setPerChainUrl = useCallback((chainId: number, url: string) => {
    setSettings((prev) => ({
      ...prev,
      perChainUrls: { ...prev.perChainUrls, [chainId]: url },
    }));
  }, []);

  const removePerChainUrl = useCallback((chainId: number) => {
    setSettings((prev) => {
      const next = { ...prev.perChainUrls };
      delete next[chainId];
      return { ...prev, perChainUrls: next };
    });
  }, []);

  const migrateChainId = useCallback((fromId: number, toId: number) => {
    if (fromId === toId) return;
    setSettings((prev) => {
      const fromUrl = prev.perChainUrls[fromId];
      if (!fromUrl) return prev;
      const nextPerChain = { ...prev.perChainUrls };
      delete nextPerChain[fromId];
      if (!nextPerChain[toId]?.trim()) nextPerChain[toId] = fromUrl;
      return { ...prev, perChainUrls: nextPerChain };
    });
  }, []);

  const reset = useCallback(() => {
    setSettings({
      strategy: DEFAULT_RPC_SETTINGS.strategy,
      provider: DEFAULT_RPC_SETTINGS.provider,
      apiKey: "",
      perChainUrls: {},
    });
  }, []);

  const appliedSettings = useMemo<RpcSettings>(() => {
    const perChainUrls: Record<number, string> = {};
    for (const [chainIdKey, raw] of Object.entries(settings.perChainUrls)) {
      const result = validateRpcUrl(raw);
      if (result.valid) perChainUrls[Number(chainIdKey)] = result.normalized;
    }

    const trimmedKey = settings.apiKey.trim();
    const keyIsValid = trimmedKey.length > 0 && validateApiKey(trimmedKey) === null;

    return {
      strategy: settings.strategy,
      provider: settings.provider,
      apiKey: keyIsValid ? trimmedKey : "",
      perChainUrls,
    };
  }, [settings]);

  const signature = useMemo(
    () => rpcSettingsSignature(appliedSettings),
    [appliedSettings],
  );

  const perChainErrors = useMemo(
    () => validatePerChainUrls(settings.perChainUrls),
    [settings.perChainUrls],
  );

  const apiKeyError = useMemo(() => {
    const trimmed = settings.apiKey.trim();
    if (trimmed.length === 0) return null;
    if (settings.provider === "quicknode" || settings.provider === "custom") {
      return null;
    }
    return validateApiKey(trimmed);
  }, [settings.apiKey, settings.provider]);

  return {
    settings,
    appliedSettings,
    signature,
    perChainErrors,
    apiKeyError,
    setStrategy,
    setProvider,
    setApiKey,
    setPerChainUrl,
    removePerChainUrl,
    migrateChainId,
    reset,
  };
}
