"use client";

import { Check, ShieldCheck, Zap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { RpcStrategy } from "@/types/rpc";
import { cn } from "@/lib/utils/cn";

const STRATEGIES: Array<{
  id: RpcStrategy;
  title: string;
  description: string;
  icon: React.ReactNode;
}> = [
  {
    id: "free-first",
    title: "Free First",
    description:
      "Try public RPCs first. On network errors, timeouts, rate limits, HTTP failures or chain-ID mismatches, retry with your configured paid endpoint.",
    icon: <ShieldCheck className="size-4" />,
  },
  {
    id: "paid-only",
    title: "Paid Only",
    description:
      "Skip public RPCs entirely. Every selected chain must have a paid provider key or per-chain URL, otherwise it is reported as not configured.",
    icon: <Zap className="size-4" />,
  },
];

export function RpcStrategySelector({
  strategy,
  onChange,
}: {
  strategy: RpcStrategy;
  onChange: (strategy: RpcStrategy) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="RPC strategy"
      className="grid gap-2 sm:grid-cols-2"
    >
      {STRATEGIES.map((option) => {
        const selected = strategy === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.id)}
            className={cn(
              "rounded-lg border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
              selected
                ? "border-primary bg-accent/35"
                : "border-border bg-card/40 hover:bg-secondary/45",
            )}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                {option.icon}
                {option.title}
                {option.id === "free-first" ? (
                  <Badge variant="secondary" className="px-1.5 py-0 text-[9px]">
                    Default
                  </Badge>
                ) : null}
              </span>
              <span
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded-full border",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border",
                )}
              >
                {selected ? <Check className="size-2.5" /> : null}
              </span>
            </span>
            <span className="mt-2 block text-xs leading-relaxed text-muted-foreground">
              {option.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}
