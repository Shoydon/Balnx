"use client";

import { useMemo, useState } from "react";
import {
  ChevronDown,
  Layers,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

import { ChainSelectorItem } from "@/components/chains/chain-selector-item";
import { CustomNetworkSheet } from "@/components/chains/custom-network-sheet";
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
import type {
  ChainDefinition,
  CustomChainActions,
} from "@/types/chain";

function matchesQuery(chain: ChainDefinition, query: string): boolean {
  if (!query) return true;
  return (
    chain.name.toLowerCase().includes(query) ||
    chain.shortName.toLowerCase().includes(query) ||
    chain.key.includes(query) ||
    String(chain.id).includes(query)
  );
}

interface ChainSelectorProps {
  chains: SelectedChainsApi;
  customChains: ChainDefinition[];
  customChainActions: CustomChainActions;
}

export function ChainSelector({
  chains,
  customChains,
  customChainActions,
}: ChainSelectorProps) {
  const {
    selectedIds,
    isSelected,
    toggleChain,
    selectMainnets,
    selectTestnets,
    selectCustom,
    clear,
  } = chains;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingChainId, setEditingChainId] = useState<number | null>(null);

  const normalizedQuery = query.trim().toLowerCase();
  const mainnets = useMemo(
    () => MAINNET_CHAINS.filter((chain) => matchesQuery(chain, normalizedQuery)),
    [normalizedQuery],
  );
  const testnets = useMemo(
    () => TESTNET_CHAINS.filter((chain) => matchesQuery(chain, normalizedQuery)),
    [normalizedQuery],
  );
  const custom = useMemo(
    () => customChains.filter((chain) => matchesQuery(chain, normalizedQuery)),
    [customChains, normalizedQuery],
  );

  const count = selectedIds.length;
  const hasResults =
    mainnets.length > 0 || testnets.length > 0 || custom.length > 0;
  const showCustomSection =
    customChains.length > 0 || normalizedQuery.length === 0;

  const editingChain =
    editingChainId === null
      ? null
      : (customChains.find((chain) => chain.id === editingChainId) ?? null);

  const openEditor = (chain: ChainDefinition | null) => {
    setEditingChainId(chain?.id ?? null);
    setOpen(false);
    setEditorOpen(true);
  };

  const handleEditorOpenChange = (next: boolean) => {
    setEditorOpen(next);
    if (!next) setEditingChainId(null);
  };

  return (
    <>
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
              {customChains.length > 0 ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={selectCustom}
                >
                  All custom
                </Button>
              ) : null}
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

            {showCustomSection ? (
              <section aria-label="Custom networks" className="mb-1">
                <div className="flex items-center justify-between gap-2 px-2.5 pb-1.5 pt-2.5">
                  <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Custom
                    <Badge variant="outline" className="px-1.5 py-0 text-[9px]">
                      {custom.length}
                    </Badge>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => openEditor(null)}
                    className="h-6 gap-1 px-1.5 text-[11px]"
                    aria-label="Add custom network"
                  >
                    <Plus className="size-3" />
                    Add
                  </Button>
                </div>
                {custom.length > 0 ? (
                  <div className="space-y-0.5">
                    {custom.map((chain) => (
                      <ChainSelectorItem
                        key={chain.id}
                        chain={chain}
                        selected={isSelected(chain.id)}
                        onToggle={toggleChain}
                        actions={
                          <>
                            <Button
                              type="button"
                              variant="ghost"
                              size="iconSm"
                              className="size-7 text-muted-foreground hover:text-foreground"
                              onClick={() => openEditor(chain)}
                              aria-label={`Edit ${chain.name}`}
                              title="Edit custom network"
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="iconSm"
                              className="size-7 text-muted-foreground hover:text-destructive"
                              onClick={() => customChainActions.remove(chain.id)}
                              aria-label={`Remove ${chain.name}`}
                              title="Remove custom network"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </>
                        }
                      />
                    ))}
                  </div>
                ) : (
                  <p className="px-2.5 py-2 text-xs leading-relaxed text-muted-foreground">
                    {customChains.length === 0
                      ? "No custom networks yet. Add any EVM-compatible network."
                      : "No custom networks match the search."}
                  </p>
                )}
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
              {customChains.length > 0
                ? ` · ${customChains.length} custom`
                : ""}
            </span>
            <span className="hidden sm:inline">Fetched concurrently</span>
          </div>
        </PopoverContent>
      </Popover>

      {editorOpen ? (
        <CustomNetworkSheet
          key={editingChain?.id ?? "new"}
          open={editorOpen}
          onOpenChange={handleEditorOpenChange}
          editingChain={editingChain}
          existingCustomIds={customChains.map((chain) => chain.id)}
          onSave={(input) =>
            editingChain
              ? customChainActions.update(editingChain.id, input)
              : customChainActions.add(input)
          }
          onRemove={
            editingChain
              ? () => customChainActions.remove(editingChain.id)
              : undefined
          }
        />
      ) : null}
    </>
  );
}
