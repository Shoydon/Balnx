"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import type { Address } from "viem";
import { CircleAlert, CircleCheck, Plus, X } from "lucide-react";

import { ChainIcon } from "@/components/chains/chain-icon";
import { CopyButton } from "@/components/ui/copy-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { resolveChainById } from "@/config/chains";
import type {
  AddManualTokenResult,
  ManualTokenMap,
} from "@/hooks/use-manual-tokens";
import type { ChainDefinition } from "@/types/chain";
import { shortenAddress } from "@/lib/utils/formatting";

interface ManualTokenImportProps {
  chainOptions: ChainDefinition[];
  customChains: ChainDefinition[];
  byChain: ManualTokenMap;
  addToken: (chainId: number, address: string) => AddManualTokenResult;
  removeToken: (chainId: number, address: Address) => void;
}

export function ManualTokenImport({
  chainOptions,
  customChains,
  byChain,
  addToken,
  removeToken,
}: ManualTokenImportProps) {
  const [selectedChainId, setSelectedChainId] = useState<number>(
    chainOptions[0]?.id ?? 0,
  );
  const chainId = chainOptions.some((chain) => chain.id === selectedChainId)
    ? selectedChainId
    : (chainOptions[0]?.id ?? 0);
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [addedMessage, setAddedMessage] = useState<string | null>(null);

  const importedEntries = Object.entries(byChain).flatMap(
    ([key, tokens]) => {
      const chain = resolveChainById(Number(key), customChains);
      if (!chain || tokens.length === 0) return [];
      return [{ chain, tokens }];
    },
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!chainId) return;
    const result = addToken(chainId, address);
    if (!result.ok) {
      setError(result.message);
      setAddedMessage(null);
      return;
    }
    const chain = chainOptions.find((item) => item.id === chainId);
    setAddress("");
    setError(null);
    setAddedMessage(
      `Contract added on ${chain?.shortName ?? "the selected network"} — its balance will be checked now.`,
    );
  };

  if (chainOptions.length === 0) return null;

  return (
    <div className="rounded-lg border border-border/70 bg-background/40 p-4">
      <div className="space-y-1">
        <h4 className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Plus className="size-4 text-primary" />
          Import a token contract
        </h4>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Plain RPC endpoints cannot enumerate every ERC-20 an address owns.
          Check an additional contract by address; it is queried alongside the
          curated token list for that network.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start"
      >
        <div className="w-full shrink-0 sm:w-44">
          <Select
            value={chainId ? String(chainId) : ""}
            onValueChange={(value) => {
              setSelectedChainId(Number(value));
              setError(null);
              setAddedMessage(null);
            }}
          >
            <SelectTrigger aria-label="Network for the imported token">
              <SelectValue placeholder="Network" />
            </SelectTrigger>
            <SelectContent>
              {chainOptions.map((chain) => (
                <SelectItem key={chain.id} value={String(chain.id)}>
                  {chain.shortName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="min-w-0 flex-1">
          <Input
            value={address}
            onChange={(event) => {
              setAddress(event.target.value);
              setError(null);
              setAddedMessage(null);
            }}
            placeholder="Token contract address (0x…)"
            aria-label="Token contract address"
            aria-invalid={Boolean(error)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className="font-mono text-xs sm:text-sm"
          />
        </div>

        <Button
          type="submit"
          variant="secondary"
          className="shrink-0 gap-1.5"
          disabled={!chainId}
        >
          <Plus className="size-3.5" />
          Add token
        </Button>
      </form>

      {error ? (
        <p
          role="alert"
          className="mt-2 flex items-start gap-1.5 text-xs text-destructive"
        >
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}

      {addedMessage ? (
        <p
          role="status"
          className="mt-2 flex items-start gap-1.5 text-xs text-success"
        >
          <CircleCheck className="mt-0.5 size-3.5 shrink-0" />
          <span>{addedMessage}</span>
        </p>
      ) : null}

      {importedEntries.length > 0 ? (
        <div className="mt-4 space-y-2 border-t border-border/70 pt-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Imported contracts
          </p>
          {importedEntries.map(({ chain, tokens }) => (
            <div
              key={chain.id}
              className="flex flex-wrap items-center gap-x-2 gap-y-1.5"
            >
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <ChainIcon chain={chain} className="size-5" />
                {chain.shortName}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {tokens.map((token) => (
                  <span
                    key={token}
                    className="inline-flex items-center gap-0.5 rounded-md border border-border/80 bg-card/70 py-0.5 pl-2 pr-0.5 font-mono text-[11px] text-foreground"
                  >
                    {shortenAddress(token, 6, 4)}
                    <CopyButton
                      value={token}
                      label={`Copy imported contract ${token} on ${chain.name}`}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="iconSm"
                      className="size-6"
                      onClick={() => removeToken(chain.id, token)}
                      aria-label={`Remove imported token ${token} on ${chain.name}`}
                      title="Remove imported token"
                    >
                      <X className="size-3" />
                    </Button>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
