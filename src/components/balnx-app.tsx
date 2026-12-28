"use client";

import { useCallback, useMemo, useState } from "react";
import {
  CircleAlert,
  Layers,
  Loader2,
  Radar,
  ShieldCheck,
  X,
} from "lucide-react";

import { ChainIcon } from "@/components/chains/chain-icon";
import { ChainBalanceCard } from "@/components/dashboard/chain-balance-card";
import { PortfolioOverview } from "@/components/dashboard/portfolio-overview";
import { RefreshControls } from "@/components/dashboard/refresh-controls";
import {
  InvalidAddressPanel,
  NoChainsPanel,
  OnboardingPanel,
  ReadyPanel,
} from "@/components/dashboard/status-panels";
import { TokenHoldingsTable } from "@/components/dashboard/token-holdings-table";
import { WalletInput } from "@/components/dashboard/wallet-input";
import { AppHeader } from "@/components/layout/app-header";
import { RpcSettings } from "@/components/rpc/rpc-settings";
import { Button } from "@/components/ui/button";
import { resolvePaidEndpoint } from "@/config/providers";
import { useCustomChains } from "@/hooks/use-custom-chains";
import { useManualTokens } from "@/hooks/use-manual-tokens";
import { usePortfolio } from "@/hooks/use-portfolio";
import { useRpcConfig } from "@/hooks/use-rpc-config";
import { useSelectedChains } from "@/hooks/use-selected-chains";
import { useWalletAddress } from "@/hooks/use-wallet-address";
import type {
  CustomChainActions,
  CustomChainRecord,
  CustomChainSaveResult,
} from "@/types/chain";

export function BalnxApp() {
  const customNetworks = useCustomChains();
  const wallet = useWalletAddress();
  const chains = useSelectedChains(customNetworks.chains);
  const rpc = useRpcConfig();
  const manualTokens = useManualTokens(customNetworks.chains);

  const addCustomChain = useCallback(
    (input: CustomChainRecord): CustomChainSaveResult => {
      const result = customNetworks.addChain(input);
      if (!result.ok) return result;
      chains.selectChain(result.chainId);
      return { ok: true };
    },
    [chains, customNetworks],
  );

  const updateCustomChain = useCallback(
    (originalId: number, input: CustomChainRecord): CustomChainSaveResult => {
      const result = customNetworks.updateChain(originalId, input);
      if (!result.ok) return result;
      if (result.chainId !== originalId) {
        chains.replaceChainId(originalId, result.chainId);
        manualTokens.migrateChainId(originalId, result.chainId);
        rpc.migrateChainId(originalId, result.chainId);
      }
      return { ok: true };
    },
    [chains, customNetworks, manualTokens, rpc],
  );

  const removeCustomChain = useCallback(
    (chainId: number) => {
      chains.deselectChain(chainId);
      manualTokens.clearChain(chainId);
      rpc.removePerChainUrl(chainId);
      customNetworks.removeChain(chainId);
    },
    [chains, customNetworks, manualTokens, rpc],
  );

  const customChainActions = useMemo<CustomChainActions>(
    () => ({
      add: addCustomChain,
      update: updateCustomChain,
      remove: removeCustomChain,
    }),
    [addCustomChain, removeCustomChain, updateCustomChain],
  );

  const [rpcOpen, setRpcOpen] = useState(false);
  const [autoRefreshMs, setAutoRefreshMs] = useState(0);
  const [showZero, setShowZero] = useState(false);

  const portfolio = usePortfolio({
    address: wallet.address,
    addressStatus: wallet.status,
    selectedChains: chains.selectedChains,
    rpcSettings: rpc.appliedSettings,
    rpcSignature: rpc.signature,
    manualTokensByChain: manualTokens.byChain,
    paused: rpcOpen,
    autoRefreshMs,
  });

  const paidCoverage = useMemo(
    () =>
      chains.selectedChains.map((chain) => ({
        chain,
        ready: resolvePaidEndpoint(chain.id, rpc.appliedSettings) !== null,
      })),
    [chains.selectedChains, rpc.appliedSettings],
  );

  const paidConfiguredSelected = paidCoverage.filter(
    (item) => item.ready,
  ).length;

  const unconfiguredPaidOnly =
    rpc.settings.strategy === "paid-only"
      ? paidCoverage.filter((item) => !item.ready).map((item) => item.chain)
      : [];

  const failedChains = portfolio.chainStates
    .filter((state) => Boolean(state.error))
    .map((state) => state.chain);

  const validAddress = wallet.address;

  const fetchButtonBusy =
    portfolio.hasRequested && (portfolio.isFetching || portfolio.status === "loading");
  const fetchButtonLabel = fetchButtonBusy
    ? "Fetching…"
    : portfolio.hasRequested
      ? "Refresh Balances"
      : "Fetch Balances";

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader
        chains={chains}
        customChains={customNetworks.chains}
        customChainActions={customChainActions}
        rpcStrategy={rpc.settings.strategy}
        paidConfiguredSelected={paidConfiguredSelected}
        onOpenRpcSettings={() => setRpcOpen(true)}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-7 sm:px-6 sm:pt-9 lg:px-8">
        <section className="max-w-3xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/60 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            <ShieldCheck className="size-3 text-primary" />
            Read-only · no login · no wallet connection
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-[32px] sm:leading-tight">
            Every chain. <span className="text-primary">One view.</span>
          </h1>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
            Paste any EVM wallet address, choose multiple networks, and fetch native and ERC-20 balances together.
          </p>
        </section>

        <section className="mt-6 rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
            <div className="min-w-0 flex-1">
              <WalletInput wallet={wallet} />
            </div>
            <Button
              type="button"
              size="lg"
              onClick={portfolio.fetchBalances}
              disabled={!portfolio.canFetch || fetchButtonBusy}
              className="h-12 shrink-0 gap-2 px-5"
            >
              {fetchButtonBusy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Radar className="size-4" />
              )}
              {fetchButtonLabel}
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/70 pt-4">
            <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              <Layers className="size-3.5" />
              Networks
            </span>
            {chains.selectedChains.length === 0 ? (
              <span className="text-xs text-muted-foreground">
                No networks selected — open the network selector to choose at
                least one.
              </span>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                {chains.selectedChains.map((chain) => (
                  <span
                    key={chain.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/50 py-1 pl-2 pr-0.5 text-xs text-foreground"
                  >
                    <ChainIcon chain={chain} className="size-5" />
                    <span>{chain.shortName}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="iconSm"
                      className="size-6"
                      onClick={() => chains.toggleChain(chain.id)}
                      aria-label={`Remove ${chain.name} from selection`}
                      title={`Remove ${chain.name}`}
                    >
                      <X className="size-3" />
                    </Button>
                  </span>
                ))}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={chains.clear}
                  className="h-7 px-2 text-[11px] text-muted-foreground"
                >
                  Clear all
                </Button>
              </div>
            )}
          </div>
        </section>

        {wallet.status === "valid" && unconfiguredPaidOnly.length > 0 ? (
          <div
            role="status"
            className="mt-4 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-xs leading-relaxed text-warning"
          >
            <p className="flex items-start gap-2">
              <CircleAlert className="mt-0.5 size-4 shrink-0" />
              <span>
                <span className="font-semibold">Paid Only mode:</span>{" "}
                {unconfiguredPaidOnly.map((chain) => chain.shortName).join(", ")}{" "}
                {unconfiguredPaidOnly.length === 1 ? "has" : "have"} no paid
                endpoint configured. Those networks will report “Not configured”
                until you add a provider API key or per-chain URL.
              </span>
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setRpcOpen(true)}
              className="shrink-0 border-warning/40 bg-transparent text-warning hover:bg-warning/15 hover:text-warning"
            >
              Open RPC settings
            </Button>
          </div>
        ) : null}

        {wallet.status === "empty" ? (
          <OnboardingPanel customChains={customNetworks.chains} />
        ) : wallet.status === "invalid" ? (
          <InvalidAddressPanel message={wallet.error} />
        ) : chains.selectedChains.length === 0 ? (
          <NoChainsPanel />
        ) : !validAddress ? null : !portfolio.hasRequested ? (
          <ReadyPanel
            address={validAddress}
            selectedChains={chains.selectedChains}
          />
        ) : (
          <div className="mt-6 space-y-6">
            <PortfolioOverview
              address={validAddress}
              status={portfolio.status}
              selectedChains={chains.selectedChains}
              successCount={portfolio.successCount}
              failureCount={portfolio.failureCount}
              tokenCount={portfolio.tokenCount}
              failedChains={failedChains}
            />

            <RefreshControls
              isFetching={portfolio.isFetching}
              lastRefreshedAt={portfolio.lastRefreshedAt}
              autoRefreshMs={autoRefreshMs}
              onAutoRefreshChange={setAutoRefreshMs}
            />

            <section
              aria-label="Network balances"
              className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
            >
              {portfolio.chainStates.map((state) => (
                <ChainBalanceCard
                  key={state.chain.id}
                  state={state}
                  walletAddress={validAddress}
                  showZero={showZero}
                  onRetry={portfolio.refetchChain}
                  onOpenRpcSettings={() => setRpcOpen(true)}
                />
              ))}
            </section>

            <TokenHoldingsTable
              holdings={portfolio.holdings}
              selectedChains={chains.selectedChains}
              customChains={customNetworks.chains}
              tokenErrors={portfolio.tokenErrors}
              manualTokens={manualTokens}
              showZero={showZero}
              onShowZeroChange={setShowZero}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-border/70 py-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 text-[11px] leading-relaxed text-muted-foreground sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold tracking-tight text-foreground">
              balnx
            </span>
            <span>Every chain. One view.</span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span>
              Read-only · No login · No wallet connection · No transactions
            </span>
          </div>
          <p>
            Wallet addresses are public blockchain information. Balnx never asks
            for private keys, seed phrases or signatures. RPC providers may
            observe the addresses you query and your network activity — use your
            own trusted RPC endpoints if that matters to you.
          </p>
        </div>
      </footer>

      <RpcSettings
        open={rpcOpen}
        onOpenChange={setRpcOpen}
        rpc={rpc}
        selectedChains={chains.selectedChains}
        customChains={customNetworks.chains}
      />
    </div>
  );
}
