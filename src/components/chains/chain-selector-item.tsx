"use client";

import { Check } from "lucide-react";

import { ChainIcon } from "@/components/chains/chain-icon";
import { ChainKindBadge } from "@/components/chains/chain-kind-badge";
import type { ChainDefinition } from "@/types/chain";
import { cn } from "@/lib/utils/cn";

export function ChainSelectorItem({
  chain,
  selected,
  onToggle,
}: {
  chain: ChainDefinition;
  selected: boolean;
  onToggle: (chainId: number) => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      onClick={() => onToggle(chain.id)}
      className={cn(
        "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
        selected && "bg-accent/45 hover:bg-accent/60",
      )}
    >
      <ChainIcon chain={chain} className="size-7" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-foreground">
          {chain.name}
        </span>
        <span className="block font-mono text-[11px] text-muted-foreground">
          Chain ID {chain.id}
        </span>
      </span>
      <ChainKindBadge kind={chain.kind} className="hidden sm:inline-flex" />
      <span
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors",
          selected
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-transparent",
        )}
      >
        {selected ? <Check className="size-3.5" /> : null}
      </span>
    </button>
  );
}
