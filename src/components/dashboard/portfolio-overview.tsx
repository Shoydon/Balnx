"use client";

import {
  CircleAlert,
  CircleCheck,
  Loader2,
  TriangleAlert,
  Wallet,
} from "lucide-react";

import { CopyButton } from "@/components/ui/copy-button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ChainDefinition } from "@/types/chain";
import type { PortfolioStatus } from "@/types/portfolio";
import { shortenAddress } from "@/lib/utils/formatting";

interface PortfolioOverviewProps {
  address: string;
  status: PortfolioStatus;
  selectedChains: ChainDefinition[];
  successCount: number;
  failureCount: number;
  tokenCount: number;
  failedChains: ChainDefinition[];
}

function StatusBadge({
  status,
  isFetching = false,
}: {
  status: PortfolioStatus;
  isFetching?: boolean;
}) {
  switch (status) {
    case "loading":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
          <Loader2 className="size-3 animate-spin" />
          Fetching balances
        </span>
      );
    case "success":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-[11px] font-medium text-success">
          <CircleCheck className="size-3" />
          All networks fetched
        </span>
      );
    case "partial":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/35 bg-warning/10 px-2.5 py-1 text-[11px] font-medium text-warning">
          <TriangleAlert className="size-3" />
          Partial results{isFetching ? " · updating" : ""}
        </span>
      );
    case "all-failed":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/35 bg-destructive/10 px-2.5 py-1 text-[11px] font-medium text-destructive">
          <CircleAlert className="size-3" />
          All networks failed
        </span>
      );
    case "ready":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
          Ready to fetch
        </span>
      );
    default:
      return null;
  }
}

export function PortfolioOverview({
  address,
  status,
  selectedChains,
  successCount,
  failureCount,
  tokenCount,
  failedChains,
}: PortfolioOverviewProps) {
  const isFetching = status === "loading";
  const failedNames = failedChains.map((chain) => chain.shortName).join(", ");

  return (
    <Card>
      <CardHeader className="gap-3 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-base">Portfolio overview</CardTitle>
            <StatusBadge status={status} isFetching={isFetching} />
          </div>

          <div className="flex max-w-full items-center gap-1 rounded-lg border border-border/80 bg-background/55 py-1 pl-2.5 pr-0.5">
            <Wallet className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate font-mono text-xs text-foreground">
              {shortenAddress(address, 8, 6)}
            </span>
            <CopyButton value={address} label="Copy wallet address" />
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{successCount}</span> of{" "}
          {selectedChains.length}{" "}
          {selectedChains.length === 1 ? "network" : "networks"} fetched
          <span aria-hidden="true"> · </span>
          <span className="font-medium text-foreground">{tokenCount}</span>{" "}
          ERC20 {tokenCount === 1 ? "token" : "tokens"} found
        </p>

        {status === "partial" ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3.5 py-3 text-xs leading-relaxed text-warning"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            <p>
              <span className="font-semibold">Partial results.</span>{" "}
              {failureCount} of {selectedChains.length} networks failed
              {failedNames ? ` (${failedNames})` : ""}. The remaining networks
              are unaffected — see each network card for details.
            </p>
          </div>
        ) : null}

        {status === "all-failed" ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-xs leading-relaxed text-destructive"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            <p>
              <span className="font-semibold">All selected networks failed.</span>{" "}
              No balances were loaded. Check your internet connection, retry
              individual networks, or review RPC settings. In Paid Only mode,
              chains without a paid endpoint are reported as not configured.
            </p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
