"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Layers, Search } from "lucide-react";

import { ChainSelectorItem } from "@/components/chains/chain-selector-item";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { MAINNET_CHAINS, TESTNET_CHAINS } from "@/config/chains";
import type { SelectedChainsApi } from "@/hooks/use-selected-chains";
import type { ChainDefinition } from "@/types/chain";

function matchesQuery(chain: ChainDefinition, query: string): boolean {
  if (!query) return true;
  return (
    chain.name.toLowerCase().includes(query) ||
    chain.shortName.toLowerCase().includes(query) ||
    chain.key.includes(query) ||
    String(chain.id).includes(query)
  );
}

export function ChainSelector({
  selectedIds,
  isSelected,
  toggleChain,
  selectMainnets,
  selectTestnets,
  clear,
}: Pick<
  SelectedChainsApi,
  | "selectedIds"
  | "isSelected"
  | "toggleChain"
  | "selectMainnets"
  | "selectTestnets"
  | "clear"
>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const normalizedQuery = query.trim().toLowerCase();
  const mainnets = useMemo(
    () => MAINNET_CHAINS.filter((chain) => matchesQuery(chain, normalizedQuery)),
    [normalizedQuery],
  );
  const testnets = useMemo(
    () => TESTNET_CHAINS.filter((chain) => matchesQuery(chain, normalizedQuery)),
    [normalizedQuery],
  );

  const count = selectedIds.length;
  const hasResults = mainnets.length > 0 || testnets.length > 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="gap-2 px-2.5 sm:px-3"
          aria-label="Select networks"
        >
          <Layers className="size-4 text-primary" />
          <span className="hidden sm:inline">
            {count === 0
              ? "Select networks"
              : `${count} ${count === 1 ? "network" : "networks"}`}
          </span>
          <span className="sm:hidden">{count}</span>
          <ChevronDown className="size-4 text-muted-foreground" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        className="w-[min(24rem,calc(100vw-2rem))] p-0"
      >
        <div className="space-y-3 border-b border-border/70 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search networks…"
              aria-label="Search networks"
              className="h-9 bg-background/70 pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={selectMainnets}
            >
              All mainnets
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={selectTestnets}
            >
              All testnets
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clear}
              className="ml-auto text-muted-foreground"
            >
              Clear all
            </Button>
          </div>
        </div>

        <div className="max-h-[min(58vh,24rem)] overflow-y-auto p-2">
          {mainnets.length > 0 ? (
            <section aria-label="Mainnets" className="mb-1">
              <div className="flex items-center justify-between px-2.5 py-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Mainnets
                </span>
                <Badge variant="secondary">{mainnets.length}</Badge>
              </div>
              <div className="space-y-0.5">
                {mainnets.map((chain) => (
                  <ChainSelectorItem
                    key={chain.id}
                    chain={chain}
                    selected={isSelected(chain.id)}
                    onToggle={toggleChain}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {testnets.length > 0 ? (
            <section aria-label="Testnets" className="mb-1">
              <div className="flex items-center justify-between px-2.5 pb-1.5 pt-2.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Testnets
                </span>
                <Badge variant="warning">{testnets.length}</Badge>
              </div>
              <div className="space-y-0.5">
                {testnets.map((chain) => (
                  <ChainSelectorItem
                    key={chain.id}
                    chain={chain}
                    selected={isSelected(chain.id)}
                    onToggle={toggleChain}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {!hasResults ? (
            <p className="px-2.5 py-8 text-center text-sm text-muted-foreground">
              No networks match “{query.trim()}”.
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-between border-t border-border/70 px-3 py-2.5 text-xs text-muted-foreground">
          <span>
            {count} selected · {MAINNET_CHAINS.length} mainnets ·{" "}
            {TESTNET_CHAINS.length} testnets
          </span>
          <span className="hidden sm:inline">Fetched concurrently</span>
        </div>
      </PopoverContent>
    </Popover>
  );
}
