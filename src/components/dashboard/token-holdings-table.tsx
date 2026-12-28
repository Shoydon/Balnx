"use client";

import { useMemo, useState } from "react";
import {
  ExternalLink,
  Info,
  Plus,
  Search,
  SlidersHorizontal,
  TriangleAlert,
} from "lucide-react";

import { ChainIcon } from "@/components/chains/chain-icon";
import { ChainKindBadge } from "@/components/chains/chain-kind-badge";
import { ManualTokenImport } from "@/components/dashboard/manual-token-import";
import { TokenIcon } from "@/components/tokens/token-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { getExplorerTokenUrl, resolveChainById } from "@/config/chains";
import type { ManualTokensApi } from "@/hooks/use-manual-tokens";
import type { HoldingRow } from "@/types/portfolio";
import type { ChainDefinition } from "@/types/chain";
import type { TokenReadError } from "@/types/token";
import {
  formatExactUnits,
  shortenAddress,
} from "@/lib/utils/formatting";
import { cn } from "@/lib/utils/cn";

type SortOption = "balance-desc" | "balance-asc" | "name-asc";

interface TokenHoldingsTableProps {
  holdings: HoldingRow[];
  selectedChains: ChainDefinition[];
  customChains: ChainDefinition[];
  tokenErrors: TokenReadError[];
  manualTokens: ManualTokensApi;
  showZero: boolean;
  onShowZeroChange: (value: boolean) => void;
}

interface HoldingGroup {
  chain: ChainDefinition;
  rows: HoldingRow[];
}

function countHoldings(rows: HoldingRow[]): number {
  return rows.filter((row) => row.balance > 0n).length;
}

interface HoldingsFiltersFieldsProps {
  stacked?: boolean;
  activeNetworkFilter: string;
  onNetworkFilterChange: (value: string) => void;
  availableChains: ChainDefinition[];
  sort: SortOption;
  onSortChange: (value: SortOption) => void;
  showZero: boolean;
  onShowZeroChange: (value: boolean) => void;
  groupByNetwork: boolean;
  onGroupByNetworkChange: (value: boolean) => void;
}

function HoldingsFiltersFields({
  stacked = false,
  activeNetworkFilter,
  onNetworkFilterChange,
  availableChains,
  sort,
  onSortChange,
  showZero,
  onShowZeroChange,
  groupByNetwork,
  onGroupByNetworkChange,
}: HoldingsFiltersFieldsProps) {
  const networkSelect = (
    <Select value={activeNetworkFilter} onValueChange={onNetworkFilterChange}>
      <SelectTrigger
        aria-label="Filter holdings by network"
        className={stacked ? "w-full" : "w-[10.5rem]"}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All networks</SelectItem>
        {availableChains.map((chain) => (
          <SelectItem key={chain.id} value={String(chain.id)}>
            {chain.shortName}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  const sortSelect = (
    <Select
      value={sort}
      onValueChange={(value) => onSortChange(value as SortOption)}
    >
      <SelectTrigger
        aria-label="Sort holdings"
        className={stacked ? "w-full" : "w-[11.5rem]"}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="balance-desc">Balance: high to low</SelectItem>
        <SelectItem value="balance-asc">Balance: low to high</SelectItem>
        <SelectItem value="name-asc">Token name A–Z</SelectItem>
      </SelectContent>
    </Select>
  );

  if (stacked) {
    return (
      <div className="space-y-3">
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-muted-foreground">
            Network
          </span>
          {networkSelect}
        </div>
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-muted-foreground">
            Sort by
          </span>
          {sortSelect}
        </div>
        <label className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          Show zero balances
          <Switch
            checked={showZero}
            onCheckedChange={onShowZeroChange}
            aria-label="Show zero balances"
          />
        </label>
        <label className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          Group by network
          <Switch
            checked={groupByNetwork}
            onCheckedChange={onGroupByNetworkChange}
            aria-label="Group holdings by network"
          />
        </label>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {networkSelect}
      {sortSelect}
      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        <Switch
          checked={showZero}
          onCheckedChange={onShowZeroChange}
          aria-label="Show zero balances"
        />
        Show zero balances
      </label>
      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        <Switch
          checked={groupByNetwork}
          onCheckedChange={onGroupByNetworkChange}
          aria-label="Group holdings by network"
        />
        Group by network
      </label>
    </div>
  );
}

function explorerUrlForRow(
  row: HoldingRow,
  chain: ChainDefinition | undefined,
): string | null {
  if (row.type !== "erc20" || !row.contractAddress) return null;
  if (!chain) return null;
  return getExplorerTokenUrl(chain, row.contractAddress);
}

function HoldingIcon({
  row,
  chain,
  className,
}: {
  row: HoldingRow;
  chain: ChainDefinition | undefined;
  className?: string;
}) {
  if (row.type === "native" && chain) {
    return (
      <TokenIcon
        chain={chain}
        symbol={row.symbol}
        native
        className={className}
      />
    );
  }
  return (
    <TokenIcon
      chain={chain}
      address={row.contractAddress}
      symbol={row.symbol}
      className={className}
    />
  );
}

function HoldingRowDesktop({
  row,
  chain,
  showNetwork,
}: {
  row: HoldingRow;
  chain: ChainDefinition | undefined;
  showNetwork: boolean;
}) {
  const explorerUrl = explorerUrlForRow(row, chain);
  const isZero = row.balance === 0n;

  return (
    <tr className="border-b border-border/40 last:border-b-0 hover:bg-secondary/25">
      <td className="px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <HoldingIcon row={row} chain={chain} className="size-7" />
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-medium text-foreground">
              {row.name}
            </span>
            {row.source === "manual" ? (
              <Badge variant="default" className="px-1.5 py-0 text-[9px]">
                Imported
              </Badge>
            ) : null}
          </span>
        </div>
      </td>
      <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-xs text-muted-foreground">
        {row.symbol}
      </td>
      {showNetwork ? (
        <td className="whitespace-nowrap px-3.5 py-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs text-foreground">
            {chain ? (
              <>
                <ChainIcon chain={chain} className="size-5" />
                <span>{chain.shortName}</span>
              </>
            ) : (
              <span>Chain {row.chainId}</span>
            )}
          </span>
        </td>
      ) : null}
      <td className="px-3.5 py-2.5">
        {row.type === "erc20" && row.contractAddress ? (
          <span className="inline-flex items-center gap-0.5">
            <span className="font-mono text-xs text-muted-foreground">
              {shortenAddress(row.contractAddress, 6, 4)}
            </span>
            <CopyButton
              value={row.contractAddress}
              label={`Copy ${row.symbol} contract address`}
            />
            {explorerUrl ? (
              <Button asChild variant="ghost" size="iconSm" className="size-7">
                <a
                  href={explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open ${row.symbol} contract in block explorer`}
                  title="Open contract in block explorer"
                >
                  <ExternalLink className="size-3.5" />
                </a>
              </Button>
            ) : null}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </td>
      <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
        <span
          className={cn(
            "font-mono text-xs tabular-nums sm:text-[13px]",
            isZero ? "text-muted-foreground" : "text-foreground",
          )}
          title={formatExactUnits(row.balance, row.decimals)}
        >
          {row.formattedBalance}{" "}
          <span className="text-muted-foreground">{row.symbol}</span>
        </span>
      </td>
      <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
        <Badge variant={row.type === "native" ? "outline" : "secondary"}>
          {row.type === "native" ? "Native" : "ERC-20"}
        </Badge>
      </td>
    </tr>
  );
}

function HoldingCardMobile({
  row,
  chain,
  showNetwork,
}: {
  row: HoldingRow;
  chain: ChainDefinition | undefined;
  showNetwork: boolean;
}) {
  const explorerUrl = explorerUrlForRow(row, chain);
  const isZero = row.balance === 0n;

  return (
    <li className="rounded-lg border border-border/70 bg-background/40 p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <HoldingIcon row={row} chain={chain} className="size-7" />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
              <span className="truncate">{row.name}</span>
              {row.source === "manual" ? (
                <Badge variant="default" className="px-1.5 py-0 text-[9px]">
                  Imported
                </Badge>
              ) : null}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="font-mono">{row.symbol}</span>
              {showNetwork ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    {chain ? (
                      <ChainIcon chain={chain} className="size-4" />
                    ) : null}
                    {chain?.shortName ?? `Chain ${row.chainId}`}
                  </span>
                </>
              ) : null}
            </p>
          </div>
        </div>
        <Badge
          variant={row.type === "native" ? "outline" : "secondary"}
          className="shrink-0"
        >
          {row.type === "native" ? "Native" : "ERC-20"}
        </Badge>
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0 text-[11px] text-muted-foreground">
          {row.type === "erc20" && row.contractAddress ? (
            <span className="inline-flex items-center gap-0.5">
              <span className="font-mono">
                {shortenAddress(row.contractAddress, 6, 4)}
              </span>
              <CopyButton
                value={row.contractAddress}
                label={`Copy ${row.symbol} contract address`}
              />
              {explorerUrl ? (
                <Button asChild variant="ghost" size="iconSm" className="size-7">
                  <a
                    href={explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${row.symbol} contract in block explorer`}
                    title="Open contract in block explorer"
                  >
                    <ExternalLink className="size-3.5" />
                  </a>
                </Button>
              ) : null}
            </span>
          ) : null}
        </div>
        <p
          className={cn(
            "shrink-0 text-right font-mono text-sm tabular-nums",
            isZero ? "text-muted-foreground" : "text-foreground",
          )}
          title={formatExactUnits(row.balance, row.decimals)}
        >
          {row.formattedBalance}{" "}
          <span className="text-xs text-muted-foreground">{row.symbol}</span>
        </p>
      </div>
    </li>
  );
}

export function TokenHoldingsTable({
  holdings,
  selectedChains,
  customChains,
  tokenErrors,
  manualTokens,
  showZero,
  onShowZeroChange,
}: TokenHoldingsTableProps) {
  const [search, setSearch] = useState("");
  const [networkFilter, setNetworkFilter] = useState<string>("all");
  const [sort, setSort] = useState<SortOption>("balance-desc");
  const [groupByNetwork, setGroupByNetwork] = useState(true);
  const [importOpen, setImportOpen] = useState(false);

  const chainFor = (chainId: number) =>
    resolveChainById(chainId, customChains);

  const availableChains = useMemo(() => {
    const ids = new Set(holdings.map((row) => row.chainId));
    return selectedChains.filter((chain) => ids.has(chain.id));
  }, [holdings, selectedChains]);

  const activeNetworkFilter =
    networkFilter !== "all" &&
    availableChains.some((chain) => String(chain.id) === networkFilter)
      ? networkFilter
      : "all";

  const normalizedSearch = search.trim().toLowerCase();

  const filteredRows = holdings.filter((row) => {
    if (!showZero && row.type === "erc20" && row.balance === 0n) return false;
    if (
      activeNetworkFilter !== "all" &&
      String(row.chainId) !== activeNetworkFilter
    ) {
      return false;
    }
    if (normalizedSearch) {
      const haystack = `${row.name} ${row.symbol}`.toLowerCase();
      if (!haystack.includes(normalizedSearch)) return false;
    }
    return true;
  });

  const sortedRows = [...filteredRows].sort((a, b) => {
    if (sort === "name-asc") {
      return (
        a.name.localeCompare(b.name) || a.symbol.localeCompare(b.symbol)
      );
    }
    const difference =
      sort === "balance-desc"
        ? b.approximateAmount - a.approximateAmount
        : a.approximateAmount - b.approximateAmount;
    if (difference !== 0) return difference;
    return a.name.localeCompare(b.name);
  });

  const groups: HoldingGroup[] = availableChains
    .map((chain) => ({
      chain,
      rows: sortedRows.filter((row) => row.chainId === chain.id),
    }))
    .filter((group) => group.rows.length > 0);

  const hasNonZeroErc20 = holdings.some(
    (row) => row.type === "erc20" && row.balance > 0n,
  );
  const hasActiveFilters =
    normalizedSearch.length > 0 || activeNetworkFilter !== "all";

  const resetFilters = () => {
    setSearch("");
    setNetworkFilter("all");
  };

  return (
    <Card>
      <CardHeader className="gap-4 border-b border-border/70">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CardTitle>Token holdings</CardTitle>
              <Badge variant="secondary">{countHoldings(filteredRows)}</Badge>
            </div>
            <CardDescription>
              Native and ERC-20 balances across networks. Identical symbols on
              different chains remain separate holdings.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant={importOpen ? "secondary" : "outline"}
            size="sm"
            onClick={() => setImportOpen((value) => !value)}
            aria-expanded={importOpen}
            aria-controls="manual-token-import"
            className="shrink-0 gap-1.5"
          >
            <Plus className="size-3.5" />
            Import token
          </Button>
        </div>

        <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1 xl:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by token name or symbol"
                aria-label="Search token holdings"
                className="bg-background/70 pl-9"
              />
            </div>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="shrink-0 gap-1.5 md:hidden"
                  aria-label="Open holdings filters"
                >
                  <SlidersHorizontal className="size-3.5" />
                  Filters
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-[min(20rem,calc(100vw-2rem))] p-3"
              >
                <HoldingsFiltersFields
                  stacked
                  activeNetworkFilter={activeNetworkFilter}
                  onNetworkFilterChange={setNetworkFilter}
                  availableChains={availableChains}
                  sort={sort}
                  onSortChange={setSort}
                  showZero={showZero}
                  onShowZeroChange={onShowZeroChange}
                  groupByNetwork={groupByNetwork}
                  onGroupByNetworkChange={setGroupByNetwork}
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="hidden md:block">
            <HoldingsFiltersFields
              activeNetworkFilter={activeNetworkFilter}
              onNetworkFilterChange={setNetworkFilter}
              availableChains={availableChains}
              sort={sort}
              onSortChange={setSort}
              showZero={showZero}
              onShowZeroChange={onShowZeroChange}
              groupByNetwork={groupByNetwork}
              onGroupByNetworkChange={setGroupByNetwork}
            />
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        {importOpen ? (
          <div id="manual-token-import">
            <ManualTokenImport
              chainOptions={selectedChains}
              customChains={customChains}
              byChain={manualTokens.byChain}
              addToken={manualTokens.addToken}
              removeToken={manualTokens.removeToken}
            />
          </div>
        ) : null}

        {tokenErrors.length > 0 ? (
          <div className="rounded-lg border border-warning/30 bg-warning/10 p-3.5 text-xs text-warning">
            <p className="flex items-center gap-1.5 font-medium">
              <TriangleAlert className="size-4 shrink-0" />
              {tokenErrors.length} token contract call
              {tokenErrors.length === 1 ? "" : "s"} failed
            </p>
            <ul className="mt-2 space-y-1.5">
              {tokenErrors.map((tokenError) => {
                const chain = chainFor(tokenError.chainId);
                return (
                  <li
                    key={`${tokenError.chainId}:${tokenError.address}:${tokenError.source}`}
                    className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2"
                  >
                    <span className="inline-flex shrink-0 items-center gap-1.5 font-medium">
                      {chain ? (
                        <ChainIcon chain={chain} className="size-4" />
                      ) : null}
                      {chain?.shortName ?? `Chain ${tokenError.chainId}`}
                    </span>
                    <span className="shrink-0 font-mono text-[11px]">
                      {shortenAddress(tokenError.address, 6, 4)}
                    </span>
                    <span className="text-[11px] leading-relaxed opacity-90">
                      {tokenError.message}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        {!hasNonZeroErc20 ? (
          <div className="flex items-start gap-2 rounded-lg border border-border/70 bg-secondary/35 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" />
            <p>
              <span className="font-medium text-foreground">
                No ERC-20 balances found.
              </span>{" "}
              Zero balances are hidden by default. Use “Import token” above to
              check another one.
            </p>
          </div>
        ) : null}

        {filteredRows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center">
            <p className="text-sm font-medium text-foreground">
              {holdings.length === 0
                ? "No holdings loaded yet"
                : "No holdings match your filters"}
            </p>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
              {hasActiveFilters
                ? "Try a different token name, symbol, or network filter."
                : "Balances will appear here once at least one network responds."}
            </p>
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={resetFilters}
                className="mt-3"
              >
                Clear filters
              </Button>
            ) : null}
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto rounded-lg border border-border/70 md:block">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border/70 bg-secondary/35 text-left text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">
                      Token name
                    </th>
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">
                      Symbol
                    </th>
                    {!groupByNetwork ? (
                      <th scope="col" className="px-3.5 py-2.5 font-semibold">
                        Network
                      </th>
                    ) : null}
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">
                      Contract address
                    </th>
                    <th
                      scope="col"
                      className="px-3.5 py-2.5 text-right font-semibold"
                    >
                      Balance
                    </th>
                    <th
                      scope="col"
                      className="px-3.5 py-2.5 text-right font-semibold"
                    >
                      Type
                    </th>
                  </tr>
                </thead>
                {groupByNetwork ? (
                  groups.map((group) => (
                    <tbody
                      key={group.chain.id}
                      className="border-b border-border/70 last:border-b-0"
                    >
                      <tr className="bg-background/45">
                        <th
                          colSpan={groupByNetwork ? 5 : 6}
                          scope="colgroup"
                          className="px-3.5 py-2 text-left"
                        >
                          <span className="inline-flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
                            <ChainIcon
                              chain={group.chain}
                              className="size-5"
                            />
                            {group.chain.name}
                            <ChainKindBadge kind={group.chain.kind} />
                            <span className="font-normal text-muted-foreground">
                              {countHoldings(group.rows)}{" "}
                              {countHoldings(group.rows) === 1
                                ? "holding"
                                : "holdings"}
                            </span>
                          </span>
                        </th>
                      </tr>
                      {group.rows.map((row) => (
                        <HoldingRowDesktop
                          key={row.id}
                          row={row}
                          chain={chainFor(row.chainId)}
                          showNetwork={!groupByNetwork}
                        />
                      ))}
                    </tbody>
                  ))
                ) : (
                  <tbody>
                    {sortedRows.map((row) => (
                      <HoldingRowDesktop
                        key={row.id}
                        row={row}
                        chain={chainFor(row.chainId)}
                        showNetwork={!groupByNetwork}
                      />
                    ))}
                  </tbody>
                )}
              </table>
            </div>

            <div className="space-y-4 md:hidden">
              {groupByNetwork ? (
                groups.map((group) => (
                  <section key={group.chain.id} className="space-y-2">
                    <div className="flex items-center gap-2 px-1 text-xs font-semibold text-foreground">
                      <ChainIcon chain={group.chain} className="size-5" />
                      {group.chain.name}
                      <ChainKindBadge kind={group.chain.kind} />
                      <span className="ml-auto font-normal text-muted-foreground">
                        {countHoldings(group.rows)}
                      </span>
                    </div>
                    <ul className="space-y-2">
                      {group.rows.map((row) => (
                        <HoldingCardMobile
                          key={row.id}
                          row={row}
                          chain={chainFor(row.chainId)}
                          showNetwork={!groupByNetwork}
                        />
                      ))}
                    </ul>
                  </section>
                ))
              ) : (
                <ul className="space-y-2">
                  {sortedRows.map((row) => (
                    <HoldingCardMobile
                      key={row.id}
                      row={row}
                      chain={chainFor(row.chainId)}
                      showNetwork={!groupByNetwork}
                    />
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
