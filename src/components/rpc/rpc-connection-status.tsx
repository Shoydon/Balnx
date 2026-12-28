"use client";

import {
  CheckCircle2,
  CircleAlert,
  Loader2,
  Wifi,
} from "lucide-react";

import { ChainIcon } from "@/components/chains/chain-icon";
import { Button } from "@/components/ui/button";
import { resolveChainById } from "@/config/chains";
import type { ChainDefinition } from "@/types/chain";
import type { ConnectionTestResult } from "@/types/rpc";
import { errorKindLabel } from "@/lib/viem/errors";
import { endpointSourceLabel, formatLatency } from "@/lib/utils/formatting";

export interface ConnectionTestEntry {
  testing: boolean;
  result?: ConnectionTestResult;
}

interface RpcConnectionStatusProps {
  chains: ChainDefinition[];
  customChains: ChainDefinition[];
  statuses: Record<number, ConnectionTestEntry>;
  isTesting: boolean;
  onTestSelected: () => void;
}

export function RpcConnectionStatus({
  chains,
  customChains,
  statuses,
  isTesting,
  onTestSelected,
}: RpcConnectionStatusProps) {
  const listed: ChainDefinition[] = [...chains];
  for (const key of Object.keys(statuses)) {
    const chainId = Number(key);
    if (listed.some((chain) => chain.id === chainId)) continue;
    const chain = resolveChainById(chainId, customChains);
    if (chain) listed.push(chain);
  }

  return (
    <div className="rounded-lg border border-border/70 bg-card/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h4 className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Wifi className="size-4 text-primary" />
            Connection testing
          </h4>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Probes the endpoint each selected network will use with your current
            strategy, including an eth_chainId check against the expected chain.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onTestSelected}
          disabled={isTesting || chains.length === 0}
          className="gap-1.5"
        >
          {isTesting ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Wifi className="size-3.5" />
          )}
          {isTesting ? "Testing…" : "Test selected networks"}
        </Button>
      </div>

      {chains.length === 0 ? (
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Select one or more networks on the dashboard to test their routing.
          You can still test a paid endpoint for any chain with the “Test paid”
          button in the per-chain list above.
        </p>
      ) : null}

      {listed.length > 0 ? (
        <ul className="mt-3 space-y-1.5">
          {listed.map((chain) => {
            const entry = statuses[chain.id];
            return (
              <li
                key={chain.id}
                className="flex flex-col gap-1 rounded-lg border border-border/60 bg-background/40 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
              >
                <span className="inline-flex shrink-0 items-center gap-2 text-xs font-medium text-foreground">
                  <ChainIcon chain={chain} className="size-5" />
                  {chain.name}
                </span>

                <div className="min-w-0 text-xs sm:text-right">
                  {!entry ? (
                    <span className="text-muted-foreground">Not tested yet</span>
                  ) : entry.testing ? (
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <Loader2 className="size-3.5 animate-spin" />
                      Testing…
                    </span>
                  ) : entry.result ? (
                    entry.result.ok ? (
                      <span className="flex flex-col items-start gap-0.5 text-success sm:items-end">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <CheckCircle2 className="size-3.5" />
                          Connected
                          {entry.result.latencyMs !== undefined
                            ? ` · ${formatLatency(entry.result.latencyMs)}`
                            : ""}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {endpointSourceLabel(entry.result.source)} ·{" "}
                          {entry.result.host}
                        </span>
                      </span>
                    ) : (
                      <span className="flex flex-col items-start gap-0.5 text-destructive sm:items-end">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <CircleAlert className="size-3.5" />
                          {entry.result.error
                            ? errorKindLabel(entry.result.error.kind)
                            : "Connection failed"}
                        </span>
                        {entry.result.error ? (
                          <span className="max-w-md text-left text-[11px] leading-relaxed text-muted-foreground sm:text-right">
                            {entry.result.error.message}
                          </span>
                        ) : null}
                        {entry.result.host ? (
                          <span className="text-[11px] text-muted-foreground">
                            {endpointSourceLabel(entry.result.source)} ·{" "}
                            {entry.result.host}
                          </span>
                        ) : null}
                      </span>
                    )
                  ) : (
                    <span className="text-muted-foreground">Not tested yet</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
