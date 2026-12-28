"use client";

import {
  Check,
  Loader2,
  Wifi,
  X,
} from "lucide-react";

import { ChainIcon } from "@/components/chains/chain-icon";
import { ChainKindBadge } from "@/components/chains/chain-kind-badge";
import type { ConnectionTestEntry } from "@/components/rpc/rpc-connection-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MAINNET_CHAINS,
  TESTNET_CHAINS,
} from "@/config/chains";
import { getProvider, resolvePaidEndpoint } from "@/config/providers";
import type { RpcConfigApi } from "@/hooks/use-rpc-config";
import type { ChainDefinition } from "@/types/chain";
import { endpointSourceLabel, formatLatency } from "@/lib/utils/formatting";
import { cn } from "@/lib/utils/cn";

interface CustomRpcFormProps {
  rpc: RpcConfigApi;
  selectedChains: ChainDefinition[];
  customChains: ChainDefinition[];
  paidCoverage: Record<number, boolean>;
  statuses: Record<number, ConnectionTestEntry>;
  onTestPaid: (chainId: number) => void;
}

function PerChainRow({
  chain,
  rpc,
  status,
  onTestPaid,
}: {
  chain: ChainDefinition;
  rpc: RpcConfigApi;
  status: ConnectionTestEntry | undefined;
  onTestPaid: (chainId: number) => void;
}) {
  const provider = getProvider(rpc.settings.provider);
  const raw = rpc.settings.perChainUrls[chain.id] ?? "";
  const error = rpc.perChainErrors.find(
    (item) => item.chainId === chain.id,
  )?.message;
  const paid = resolvePaidEndpoint(chain.id, rpc.appliedSettings);
  const testing = status?.testing === true;

  const inputLabel =
    provider.id === "quicknode"
      ? "QuickNode endpoint URL"
      : provider.id === "custom"
        ? "Custom RPC URL"
        : "Per-chain RPC URL";

  const placeholder =
    provider.id === "quicknode"
      ? "https://your-endpoint.quiknode.pro/…"
      : provider.id === "custom"
        ? "https://rpc.example.com"
        : "https://… (optional override)";

  let helper: React.ReactNode;
  if (error) {
    helper = <span className="text-destructive">{error}</span>;
  } else if (paid) {
    helper = (
      <span className="text-success">
        Paid endpoint ready (
        {paid.source === "per-chain"
          ? "per-chain URL"
          : `via ${provider.name} API key`}
        )
      </span>
    );
  } else if (provider.generatesUrls && !provider.supportsChain(chain.id)) {
    helper = (
      <span className="text-warning">
        {provider.name} does not support this chain — use a per-chain URL or
        switch providers.
      </span>
    );
  } else if (provider.generatesUrls) {
    helper = (
      <span className="text-muted-foreground">
        Public RPC only — add a valid API key or a per-chain URL.
      </span>
    );
  } else {
    helper = (
      <span className="text-muted-foreground">
        Public RPC only — no URL configured for this chain.
      </span>
    );
  }

  return (
    <div className="rounded-lg border border-border/60 bg-background/35 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          <ChainIcon chain={chain} className="size-5" />
          <span className="truncate text-xs font-medium text-foreground">
            {chain.name}
          </span>
          <ChainKindBadge
            kind={chain.kind}
            className="hidden px-1.5 py-0 text-[9px] sm:inline-flex"
          />
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onTestPaid(chain.id)}
          disabled={testing}
          className="h-7 shrink-0 gap-1.5 px-2 text-[11px] text-muted-foreground hover:text-foreground"
          title={`Test the paid endpoint for ${chain.name}`}
        >
          {testing ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <Wifi className="size-3" />
          )}
          Test paid
        </Button>
      </div>

      <div className="mt-2 flex items-center gap-1">
        <Input
          value={raw}
          onChange={(event) => rpc.setPerChainUrl(chain.id, event.target.value)}
          placeholder={placeholder}
          aria-label={`${inputLabel} for ${chain.name}`}
          aria-invalid={Boolean(error)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className={cn(
            "h-8 font-mono text-xs",
            error && "border-destructive focus-visible:border-destructive",
          )}
        />
        {raw.length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="iconSm"
            className="size-8 shrink-0"
            onClick={() => rpc.removePerChainUrl(chain.id)}
            aria-label={`Clear per-chain URL for ${chain.name}`}
            title="Clear URL"
          >
            <X className="size-3.5" />
          </Button>
        ) : null}
      </div>

      <p className="mt-1.5 text-[11px] leading-relaxed">{helper}</p>

      {status && !testing && status.result ? (
        status.result.ok ? (
          <p className="mt-1 text-[11px] leading-relaxed text-success">
            Test connected via {endpointSourceLabel(status.result.source)} (
            {status.result.host})
            {status.result.latencyMs !== undefined
              ? ` · ${formatLatency(status.result.latencyMs)}`
              : ""}
          </p>
        ) : (
          <p className="mt-1 break-words text-[11px] leading-relaxed text-destructive">
            Test failed:{" "}
            {status.result.error?.message ?? "Unknown error"}
          </p>
        )
      ) : null}
    </div>
  );
}

export function CustomRpcForm({
  rpc,
  selectedChains,
  customChains,
  paidCoverage,
  statuses,
  onTestPaid,
}: CustomRpcFormProps) {
  const provider = getProvider(rpc.settings.provider);
  const configuredCount = selectedChains.filter(
    (chain) => paidCoverage[chain.id],
  ).length;

  return (
    <div className="space-y-4">
      {selectedChains.length > 0 ? (
        <div className="rounded-lg border border-border/70 bg-background/40 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-foreground">
              Paid endpoints on selected networks
            </p>
            <span className="text-[11px] text-muted-foreground">
              {configuredCount} of {selectedChains.length} configured
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {selectedChains.map((chain) => {
              const ready = paidCoverage[chain.id] === true;
              return (
                <span
                  key={chain.id}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px]",
                    ready
                      ? "border-success/30 bg-success/10 text-success"
                      : "border-border bg-card/50 text-muted-foreground",
                  )}
                >
                  <ChainIcon chain={chain} className="size-4" />
                  {chain.shortName}
                  {ready ? (
                    <Check className="size-3" />
                  ) : (
                    <X className="size-3" />
                  )}
                </span>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            A paid endpoint comes from the active provider&apos;s API key or a
            per-chain URL below. In Paid Only mode, networks without one are
            reported as not configured.
          </p>
        </div>
      ) : (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Select networks on the dashboard to see which ones have a configured
          paid endpoint.
        </p>
      )}

      <div className="space-y-4">
        {[
          { label: "Mainnets", chains: MAINNET_CHAINS },
          { label: "Testnets", chains: TESTNET_CHAINS },
          ...(customChains.length > 0
            ? [{ label: "Custom", chains: customChains }]
            : []),
        ].map((section) => (
          <div key={section.label}>
            <p className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {section.label}
              <Badge variant="secondary" className="px-1.5 py-0 text-[9px]">
                {section.chains.length}
              </Badge>
            </p>
            <div className="space-y-2">
              {section.chains.map((chain) => (
                <PerChainRow
                  key={chain.id}
                  chain={chain}
                  rpc={rpc}
                  status={statuses[chain.id]}
                  onTestPaid={onTestPaid}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {provider.id === "quicknode"
          ? "QuickNode endpoints are chain-specific. Paste the full HTTP endpoint URL for each chain you want to route through QuickNode."
          : provider.id === "custom"
            ? "Enter a per-chain URL for every network you want to use a private or custom RPC endpoint. Remote URLs must use https://."
            : "Optional: override the provider-generated URL for a specific chain. Per-chain URLs always take precedence over the provider API key."}
      </p>
    </div>
  );
}
