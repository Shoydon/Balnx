"use client";

import Link from "next/link";
import { Settings2 } from "lucide-react";

import { ChainSelector } from "@/components/chains/chain-selector";
import { LogoMark } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import type { SelectedChainsApi } from "@/hooks/use-selected-chains";
import type {
  ChainDefinition,
  CustomChainActions,
} from "@/types/chain";
import type { RpcStrategy } from "@/types/rpc";
import { cn } from "@/lib/utils/cn";

interface AppHeaderProps {
  chains: SelectedChainsApi;
  customChains: ChainDefinition[];
  customChainActions: CustomChainActions;
  rpcStrategy: RpcStrategy;
  paidConfiguredSelected: number;
  onOpenRpcSettings: () => void;
}

export function AppHeader({
  chains,
  customChains,
  customChainActions,
  rpcStrategy,
  paidConfiguredSelected,
  onOpenRpcSettings,
}: AppHeaderProps) {
  const selectedCount = chains.selectedIds.length;
  const paidOnlyIncomplete =
    rpcStrategy === "paid-only" && paidConfiguredSelected < selectedCount;

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          aria-label="balnx home"
        >
          <LogoMark className="size-8" />
          <span className="flex flex-col leading-none">
            <span className="text-[19px] font-semibold tracking-tight text-foreground">
              balnx
            </span>
            <span className="mt-0.5 hidden text-[10px] uppercase tracking-[0.18em] text-muted-foreground lg:block">
              Every chain. One view.
            </span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <ChainSelector
            chains={chains}
            customChains={customChains}
            customChainActions={customChainActions}
          />

          <Button
            type="button"
            variant="outline"
            onClick={onOpenRpcSettings}
            className="gap-2 px-2.5 sm:px-3"
            aria-label="Open RPC settings"
          >
            <span className="relative flex">
              <Settings2 className="size-4" />
              <span
                className={cn(
                  "absolute -right-1 -top-1 size-1.5 rounded-full ring-2 ring-card",
                  paidOnlyIncomplete ? "bg-warning" : "bg-success",
                )}
                aria-hidden="true"
              />
            </span>
            <span className="hidden md:inline">RPC settings</span>
            <span className="md:hidden">RPC</span>
          </Button>

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
