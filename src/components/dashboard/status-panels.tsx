"use client";

import type { Address } from "viem";
import { CircleAlert, Layers, Radar, Wallet } from "lucide-react";

import { ChainIcon } from "@/components/chains/chain-icon";
import { Card } from "@/components/ui/card";
import { CHAINS, MAINNET_CHAINS, TESTNET_CHAINS } from "@/config/chains";
import type { ChainDefinition } from "@/types/chain";
import { shortenAddress } from "@/lib/utils/formatting";

const STEPS = [
  {
    number: "01",
    title: "Paste an address",
    description: "Any 0x EVM wallet address.",
  },
  {
    number: "02",
    title: "Choose networks",
    description: "Mix mainnets and testnets in one portfolio view.",
  },
  {
    number: "03",
    title: "Fetch balances",
    description: "Native and curated ERC-20 balances load concurrently.",
  },
];

export function OnboardingPanel({
  customChains = [],
}: {
  customChains?: ChainDefinition[];
}) {
  const allChains = [...CHAINS, ...customChains];

  return (
    <Card className="mt-6 border-dashed">
      <div className="p-5 sm:p-6">
        <h2 className="text-base font-semibold text-foreground">
          Start with any public wallet address
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Paste an EVM address above, pick the networks you care about, then
          fetch balances.
        </p>

        <ol className="mt-4 grid gap-2 sm:grid-cols-3">
          {STEPS.map((step) => (
            <li
              key={step.number}
              className="rounded-lg border border-border/70 bg-background/40 px-3.5 py-3"
            >
              <span className="font-mono text-[11px] font-semibold text-primary">
                {step.number}
              </span>
              <p className="mt-1 text-xs font-medium text-foreground">
                {step.title}
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                {step.description}
              </p>
            </li>
          ))}
        </ol>

        <div className="mt-5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <span className="font-semibold uppercase tracking-[0.12em]">
            Supported
          </span>
          <span className="flex flex-wrap items-center gap-1.5">
            {allChains.map((chain) => (
              <span key={chain.id} title={chain.name}>
                <ChainIcon chain={chain} className="size-5" />
              </span>
            ))}
          </span>
          <span>
            {MAINNET_CHAINS.length} mainnets · {TESTNET_CHAINS.length} testnets
            {customChains.length > 0 ? ` · ${customChains.length} custom` : ""}{" "}
            · public RPCs by default
          </span>
        </div>
      </div>
    </Card>
  );
}

export function InvalidAddressPanel({
  message,
}: {
  message: string | null;
}) {
  return (
    <Card className="mt-6 border-destructive/30">
      <div className="flex items-start gap-3 p-5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-destructive/30 bg-destructive/10 text-destructive">
          <CircleAlert className="size-5" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-foreground">
            That address doesn&apos;t look valid
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {message ??
              "Enter a valid 42-character EVM address (0x followed by 40 hexadecimal characters) to continue."}
          </p>
        </div>
      </div>
    </Card>
  );
}

export function NoChainsPanel() {
  return (
    <Card className="mt-6 border-dashed">
      <div className="flex items-start gap-3 p-5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
          <Layers className="size-5" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-foreground">
            No networks selected
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Open the network selector in the header and choose one or more
            networks — mainnets, testnets, custom networks, or any mix. Your
            selection is saved in this browser.
          </p>
        </div>
      </div>
    </Card>
  );
}

export function ReadyPanel({
  address,
  selectedChains,
}: {
  address: Address | null;
  selectedChains: ChainDefinition[];
}) {
  const count = selectedChains.length;
  return (
    <Card className="mt-6">
      <div className="flex flex-wrap items-center gap-4 p-5">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
          <Radar className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">
            Ready to fetch
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Click{" "}
            <span className="font-medium text-foreground">Fetch Balances</span>{" "}
            to query {count} {count === 1 ? "network" : "networks"}
            {address ? ` for ${shortenAddress(address, 6, 4)}` : ""}. Each network
            loads independently — a failed chain never blocks the others.
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {selectedChains.map((chain) => (
              <span
                key={chain.id}
                className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-background/45 px-2 py-1 text-[11px] text-muted-foreground"
              >
                <ChainIcon chain={chain} className="size-4" />
                {chain.shortName}
              </span>
            ))}
          </div>
        </div>
        <span className="hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:inline-flex">
          <Wallet className="size-3.5" />
          Read-only
        </span>
      </div>
    </Card>
  );
}
