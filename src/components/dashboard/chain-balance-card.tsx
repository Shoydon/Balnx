"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  CircleAlert,
  Coins,
  ExternalLink,
  Loader2,
  RefreshCw,
  Settings2,
  TriangleAlert,
  WifiOff,
} from "lucide-react";

import { ChainIcon } from "@/components/chains/chain-icon";
import { ChainKindBadge } from "@/components/chains/chain-kind-badge";
import { TokenIcon } from "@/components/tokens/token-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getExplorerAddressUrl } from "@/config/chains";
import type { ChainState } from "@/hooks/use-portfolio";
import type { RpcErrorKind } from "@/types/rpc";
import { errorKindLabel } from "@/lib/viem/errors";
import {
  endpointSourceLabel,
  formatExactUnits,
  formatLatency,
  shortenAddress,
} from "@/lib/utils/formatting";

interface ChainBalanceCardProps {
  state: ChainState;
  walletAddress: string;
  showZero: boolean;
  onRetry: (chainId: number) => void;
  onOpenRpcSettings: () => void;
}

const SETTINGS_ERROR_KINDS: ReadonlySet<RpcErrorKind> = new Set([
  "unconfigured",
  "unauthorized",
  "chain_mismatch",
  "unsupported_chain",
]);

function rpcSourcePill(data: NonNullable<ChainState["data"]>): string {
  const label = endpointSourceLabel(data.endpointSource);
  if (data.attempts.length <= 1) return label;
  if (data.endpointSource === "public") return "Public backup RPC";
  return `${label} · fallback`;
}

export function ChainBalanceCard({
  state,
  walletAddress,
  showZero,
  onRetry,
  onOpenRpcSettings,
}: ChainBalanceCardProps) {
  const { chain, data, error, isLoading, isFetching } = state;
  const [expanded, setExpanded] = useState(false);

  const explorerUrl = getExplorerAddressUrl(chain, walletAddress);
  const nonzeroTokens = data
    ? data.tokens.filter((token) => token.balance > 0n).length
    : 0;
  const visibleTokens = data
    ? data.tokens.filter((token) => showZero || token.balance > 0n)
    : [];

  let statusBadge: React.ReactNode;
  if (error && !data) {
    statusBadge = (
      <Badge variant="destructive">
        <CircleAlert className="size-3" />
        {errorKindLabel(error.error.kind)}
      </Badge>
    );
  } else if (isLoading) {
    statusBadge = (
      <Badge variant="secondary">
        <Loader2 className="size-3 animate-spin" />
        Fetching
      </Badge>
    );
  } else if (error && data) {
    statusBadge = (
      <Badge variant="warning">
        {isFetching ? (
          <Loader2 className="size-3 animate-spin" />
        ) : (
          <TriangleAlert className="size-3" />
        )}
        {isFetching ? "Retrying" : "Refresh failed"}
      </Badge>
    );
  } else if (data) {
    statusBadge = (
      <Badge
        variant="success"
        title={`${endpointSourceLabel(data.endpointSource)} · ${data.endpointHost} · ${formatLatency(data.latencyMs)}`}
      >
        {isFetching ? (
          <Loader2 className="size-3 animate-spin" />
        ) : (
          <span className="size-1.5 rounded-full bg-success" />
        )}
        {rpcSourcePill(data)}
      </Badge>
    );
  } else {
    statusBadge = <Badge variant="outline">Waiting</Badge>;
  }

  return (
    <Card className="flex flex-col">
      <div className="flex items-start justify-between gap-3 p-5 pb-3">
        <div className="flex min-w-0 items-center gap-3">
          <ChainIcon chain={chain} className="size-9" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {chain.name}
            </p>
            <div className="mt-1 flex items-center gap-1.5">
              <ChainKindBadge kind={chain.kind} />
              <span className="font-mono text-[10px] text-muted-foreground">
                Chain ID {chain.id}
              </span>
            </div>
          </div>
        </div>
        <span className="shrink-0">{statusBadge}</span>
      </div>

      <div className="flex-1 px-5 pb-5">
        {error && !data ? (
          <div className="space-y-3">
            <div className="flex size-10 items-center justify-center rounded-lg border border-destructive/30 bg-destructive/10 text-destructive">
              <WifiOff className="size-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                {errorKindLabel(error.error.kind)}
              </p>
              <p className="mt-1 break-words text-sm leading-relaxed text-muted-foreground">
                {error.error.message}
              </p>
              {error.attempts.length > 0 ? (
                <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                  Tried {error.attempts.length} endpoint
                  {error.attempts.length === 1 ? "" : "s"}:{" "}
                  {error.attempts
                    .map(
                      (attempt) =>
                        `${endpointSourceLabel(attempt.source)} (${attempt.host})`,
                    )
                    .join(", ")}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRetry(chain.id)}
                className="gap-1.5"
              >
                <RefreshCw className="size-3.5" />
                Retry
              </Button>
              {SETTINGS_ERROR_KINDS.has(error.error.kind) ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={onOpenRpcSettings}
                  className="gap-1.5"
                >
                  <Settings2 className="size-3.5" />
                  RPC settings
                </Button>
              ) : null}
            </div>
          </div>
        ) : isLoading && !data ? (
          <div className="space-y-3 py-1" aria-busy="true" aria-label={`Loading ${chain.name} balances`}>
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-44" />
            <Skeleton className="h-3 w-36" />
          </div>
        ) : data ? (
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <span
                className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-[26px]"
                title={formatExactUnits(data.native.balance, data.native.decimals)}
              >
                {data.native.formattedBalance}
              </span>
              <span className="text-sm font-medium text-muted-foreground">
                {data.native.symbol}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Native balance
            </p>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Coins className="size-3.5" />
                {data.tokens.length === 0
                  ? "No ERC-20 tokens checked"
                  : `${nonzeroTokens} ERC-20 ${nonzeroTokens === 1 ? "token" : "tokens"} held`}
              </span>
              {data.tokens.length > nonzeroTokens ? (
                <span>· {data.tokens.length} contracts checked</span>
              ) : null}
              {data.tokenErrors.length > 0 ? (
                <span className="text-warning">
                  · {data.tokenErrors.length} token call
                  {data.tokenErrors.length === 1 ? "" : "s"} failed
                </span>
              ) : null}
            </div>

            {error ? (
              <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-[11px] leading-relaxed text-warning">
                <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  Latest refresh failed: {error.error.message} Showing the
                  previous result.
                </span>
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Waiting for the fetch to start.
          </p>
        )}
      </div>

      {expanded && data ? (
        <div className="space-y-3 border-t border-border/70 px-5 py-4">
          {visibleTokens.length === 0 ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {data.tokens.length === 0
                ? "No curated ERC-20 contracts exist for this network yet. Import a token contract below to check it."
                : "No ERC-20 balances to show. Turn on “Show zero balances” to see the contracts that were checked."}
            </p>
          ) : (
            <ul className="space-y-1.5">
              {visibleTokens.map((token) => (
                <li
                  key={token.address}
                  className="flex items-center justify-between gap-3 rounded-lg bg-secondary/45 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <TokenIcon
                      chain={chain}
                      address={token.address}
                      symbol={token.symbol}
                      className="size-6"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-foreground">
                        {token.name}{" "}
                        <span className="text-muted-foreground">
                          · {token.symbol}
                        </span>
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                        {shortenAddress(token.address, 6, 4)}
                        {token.source === "manual" ? (
                          <span className="font-sans uppercase tracking-wider text-primary">
                            Imported
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>
                  <p
                    className="shrink-0 font-mono text-xs tabular-nums text-foreground"
                    title={formatExactUnits(token.balance, token.decimals)}
                  >
                    {token.formattedBalance}{" "}
                    <span className="text-muted-foreground">
                      {token.symbol}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          )}

          {data.tokenErrors.length > 0 ? (
            <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
              <p className="font-medium">
                {data.tokenErrors.length} token contract call
                {data.tokenErrors.length === 1 ? "" : "s"} failed
              </p>
              <ul className="mt-1.5 space-y-1">
                {data.tokenErrors.map((tokenError) => (
                  <li
                    key={`${tokenError.address}:${tokenError.source}`}
                    className="font-mono text-[11px] leading-relaxed"
                  >
                    {shortenAddress(tokenError.address, 6, 4)} —{" "}
                    {tokenError.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      <CardFooter className="justify-between gap-2 border-t border-border/70 px-5 py-3">
        <div className="flex min-w-0 items-center gap-3 text-xs text-muted-foreground">
          <a
            href={explorerUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1 transition-colors hover:text-foreground"
            title={`Open this wallet on the ${chain.name} block explorer`}
          >
            <ExternalLink className="size-3.5" />
            Explorer
          </a>
          {data ? (
            <span
              className="hidden truncate sm:inline"
              title={`${endpointSourceLabel(data.endpointSource)} · ${data.endpointHost}`}
            >
              {data.endpointHost}
            </span>
          ) : null}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setExpanded((value) => !value)}
          disabled={!data}
          aria-expanded={expanded}
          className="shrink-0 gap-1 text-muted-foreground hover:text-foreground"
        >
          {expanded ? "Hide tokens" : "Tokens"}
          {expanded ? (
            <ChevronUp className="size-3.5" />
          ) : (
            <ChevronDown className="size-3.5" />
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}
