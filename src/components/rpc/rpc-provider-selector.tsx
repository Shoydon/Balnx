"use client";

import { Check } from "lucide-react";

import { PROVIDER_LIST } from "@/config/providers";
import type { ProviderId } from "@/types/rpc";
import { cn } from "@/lib/utils/cn";

export function RpcProviderSelector({
  provider,
  onChange,
}: {
  provider: ProviderId;
  onChange: (provider: ProviderId) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Paid RPC provider"
      className="grid gap-2 sm:grid-cols-2"
    >
      {PROVIDER_LIST.map((item) => {
        const selected = provider === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(item.id)}
            className={cn(
              "rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
              selected
                ? "border-primary bg-accent/35"
                : "border-border bg-card/40 hover:bg-secondary/45",
            )}
          >
            <span className="flex items-center gap-2">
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
              <span className="text-sm font-medium text-foreground">
                {item.name}
              </span>
            </span>
            <span className="mt-1.5 block pl-6 text-xs leading-relaxed text-muted-foreground">
              {item.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}
