"use client";

import { useCallback, useState } from "react";
import {
  Eye,
  EyeOff,
  KeyRound,
  RotateCcw,
  Settings2,
  ShieldCheck,
} from "lucide-react";

import {
  CustomRpcForm,
} from "@/components/rpc/custom-rpc-form";
import {
  RpcConnectionStatus,
  type ConnectionTestEntry,
} from "@/components/rpc/rpc-connection-status";
import { RpcProviderSelector } from "@/components/rpc/rpc-provider-selector";
import { RpcStrategySelector } from "@/components/rpc/rpc-strategy-selector";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getPaidEndpointStatus, getProvider } from "@/config/providers";
import type { RpcConfigApi } from "@/hooks/use-rpc-config";
import type { ChainDefinition } from "@/types/chain";
import {
  createRpcRouter,
  type ConnectionTarget,
} from "@/lib/viem/rpc-router";
import { cn } from "@/lib/utils/cn";

interface RpcSettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rpc: RpcConfigApi;
  selectedChains: ChainDefinition[];
  customChains: ChainDefinition[];
}

function SectionHeading({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="space-y-0.5">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function RpcSettings({
  open,
  onOpenChange,
  rpc,
  selectedChains,
  customChains,
}: RpcSettingsProps) {
  const provider = getProvider(rpc.settings.provider);
  const [showKey, setShowKey] = useState(false);
  const [statusState, setStatusState] = useState<{
    signature: string;
    entries: Record<number, ConnectionTestEntry>;
  }>(() => ({ signature: rpc.signature, entries: {} }));
  const [isTestingSelected, setIsTestingSelected] = useState(false);

  const statuses =
    statusState.signature === rpc.signature ? statusState.entries : {};

  const paidCoverage = getPaidEndpointStatus(
    selectedChains.map((chain) => chain.id),
    rpc.appliedSettings,
  );
  const unconfiguredSelected = selectedChains.filter(
    (chain) => !paidCoverage[chain.id],
  );

  const testChains = useCallback(
    async (chainIds: number[], target: ConnectionTarget) => {
      if (chainIds.length === 0) return;
      const signature = rpc.signature;
      const router = createRpcRouter(rpc.appliedSettings, {
        chains: customChains,
      });

      setStatusState((previous) => {
        const entries = {
          ...(previous.signature === signature ? previous.entries : {}),
        };
        for (const chainId of chainIds) entries[chainId] = { testing: true };
        return { signature, entries };
      });

      await Promise.all(
        chainIds.map(async (chainId) => {
          const result = await router.testConnection(chainId, target);
          setStatusState((previous) => {
            const entries = {
              ...(previous.signature === signature ? previous.entries : {}),
            };
            entries[chainId] = { testing: false, result };
            return { signature, entries };
          });
        }),
      );
    },
    [customChains, rpc.appliedSettings, rpc.signature],
  );

  const testSelected = useCallback(async () => {
    if (selectedChains.length === 0) return;
    setIsTestingSelected(true);
    try {
      await testChains(
        selectedChains.map((chain) => chain.id),
        "auto",
      );
    } finally {
      setIsTestingSelected(false);
    }
  }, [selectedChains, testChains]);

  const testPaid = useCallback(
    (chainId: number) => {
      void testChains([chainId], "paid");
    },
    [testChains],
  );

  const resetAll = () => {
    rpc.reset();
    setStatusState({ signature: "", entries: {} });
    setShowKey(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Settings2 className="size-5 text-primary" />
            RPC settings
          </SheetTitle>
          <SheetDescription>
            Choose how Balnx reaches each network. Public endpoints work with no
            account; add a provider key or per-chain URLs for paid routing and
            fallback.
          </SheetDescription>
        </SheetHeader>

        <SheetBody className="space-y-7">
          <section className="space-y-2.5">
            <SectionHeading
              title="Routing strategy"
              hint="Applied to every network fetch."
            />
            <RpcStrategySelector
              strategy={rpc.settings.strategy}
              onChange={rpc.setStrategy}
            />
            {rpc.settings.strategy === "paid-only" &&
            unconfiguredSelected.length > 0 ? (
              <p
                role="status"
                className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2.5 text-xs leading-relaxed text-warning"
              >
                Paid Only is active, but{" "}
                {unconfiguredSelected
                  .map((chain) => chain.shortName)
                  .join(", ")}{" "}
                {unconfiguredSelected.length === 1
                  ? "has no paid endpoint"
                  : "have no paid endpoint"}
                . Those networks will be reported as not configured until you add
                one below.
              </p>
            ) : null}
          </section>

          <section className="space-y-2.5">
            <SectionHeading
              title="Paid provider"
              hint="Optional — Free First works without one."
            />
            <RpcProviderSelector
              provider={rpc.settings.provider}
              onChange={(nextProvider) => {
                setShowKey(false);
                rpc.setProvider(nextProvider);
              }}
            />

            {provider.keyRequired ? (
              <div className="space-y-2.5 rounded-lg border border-border/70 bg-card/40 p-4">
                <Label
                  htmlFor="rpc-api-key"
                  className="flex items-center gap-1.5"
                >
                  <KeyRound className="size-3.5 text-primary" />
                  {provider.keyLabel}
                </Label>
                <div className="relative">
                  <Input
                    id="rpc-api-key"
                    type={showKey ? "text" : "password"}
                    value={rpc.settings.apiKey}
                    onChange={(event) => rpc.setApiKey(event.target.value)}
                    placeholder={provider.keyPlaceholder}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-invalid={Boolean(rpc.apiKeyError)}
                    aria-describedby={
                      rpc.apiKeyError
                        ? "rpc-api-key-error"
                        : "rpc-api-key-help"
                    }
                    className={cn(
                      "pr-11 font-mono text-xs sm:text-sm",
                      rpc.apiKeyError && "border-destructive",
                    )}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="iconSm"
                    onClick={() => setShowKey((value) => !value)}
                    aria-label={showKey ? "Hide API key" : "Show API key"}
                    title={showKey ? "Hide API key" : "Show API key"}
                    className="absolute right-1 top-1/2 size-8 -translate-y-1/2"
                  >
                    {showKey ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </Button>
                </div>
                {rpc.apiKeyError ? (
                  <p
                    id="rpc-api-key-error"
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {rpc.apiKeyError}
                  </p>
                ) : null}
                <p
                  id="rpc-api-key-help"
                  className="text-[11px] leading-relaxed text-muted-foreground"
                >
                  {provider.keyHelp}
                  {provider.docsUrl ? (
                    <>
                      {" "}
                      ·{" "}
                      <a
                        href={provider.docsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary underline-offset-4 hover:underline"
                      >
                        Provider docs
                      </a>
                    </>
                  ) : null}
                </p>
                {!rpc.appliedSettings.apiKey ? (
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Enter a valid key to activate paid endpoints for supported
                    chains. Until then, Free First keeps using public RPCs.
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="rounded-lg border border-border/70 bg-card/40 p-3.5 text-xs leading-relaxed text-muted-foreground">
                {provider.id === "quicknode"
                  ? "QuickNode RPC URLs are unique per chain. Paste each full QuickNode endpoint URL in the per-chain configuration below; no provider-level key is used."
                  : "No API key is required for this option. Enter a custom URL per chain below; chains without one keep using public RPCs."}
              </p>
            )}

            <div className="flex items-start gap-2 rounded-lg border border-border/70 bg-secondary/35 px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
              <p>
                Your API key is stored temporarily in browser memory and cleared
                when you refresh the page. Requests are sent directly to your
                selected RPC provider. Client-side API keys may be visible in
                browser network requests.
              </p>
            </div>
          </section>

          <section className="space-y-2.5">
            <SectionHeading
              title="Per-chain configuration"
              hint="Custom RPC URLs, QuickNode endpoints, or per-chain overrides."
            />
            <CustomRpcForm
              rpc={rpc}
              selectedChains={selectedChains}
              customChains={customChains}
              paidCoverage={paidCoverage}
              statuses={statuses}
              onTestPaid={testPaid}
            />
          </section>

          <section className="space-y-2.5">
            <SectionHeading
              title="Connection testing"
              hint="Probe endpoints without fetching balances."
            />
            <RpcConnectionStatus
              chains={selectedChains}
              customChains={customChains}
              statuses={statuses}
              isTesting={isTestingSelected}
              onTestSelected={() => void testSelected()}
            />
          </section>
        </SheetBody>

        <SheetFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetAll}
            className="gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            Reset configuration
          </Button>
          <span className="hidden text-[11px] text-muted-foreground sm:inline">
            Clears the API key, custom URLs and test results.
          </span>
          <SheetClose asChild>
            <Button type="button" size="sm" className="ml-auto">
              Done
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
