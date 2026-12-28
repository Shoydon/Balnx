"use client";

import { useState } from "react";
import Image from "next/image";

import type { ChainDefinition, ChainFamily } from "@/types/chain";
import { cn } from "@/lib/utils/cn";

const FAMILY_COLORS: Record<ChainFamily, string> = {
  ethereum: "#627eea",
  base: "#0052ff",
  arbitrum: "#2684e8",
  optimism: "#ff0420",
  polygon: "#8247e5",
  avalanche: "#e84142",
};

function FamilyGlyph({ family }: { family: ChainFamily }) {
  switch (family) {
    case "ethereum":
      return (
        <>
          <path
            d="M16 5.4 23.6 16.1 16 20.6 8.4 16.1Z"
            fill="#fff"
            fillOpacity="0.95"
          />
          <path d="M16 22 23.6 17.5 16 26.6 8.4 17.5Z" fill="#fff" fillOpacity="0.62" />
        </>
      );
    case "base":
      return (
        <>
          <circle
            cx="16"
            cy="16"
            r="7.3"
            fill="none"
            stroke="#fff"
            strokeWidth="2.6"
          />
          <rect x="14.4" y="10.6" width="3.2" height="10.8" rx="1.6" fill="#fff" />
        </>
      );
    case "arbitrum":
      return (
        <>
          <path d="M11.4 23.6 17.6 7.8h3.6l-6.2 15.8Z" fill="#fff" />
          <path
            d="M15.4 23.6 21.6 7.8h3.6l-6.2 15.8Z"
            fill="#fff"
            fillOpacity="0.62"
          />
        </>
      );
    case "optimism":
      return (
        <>
          <circle
            cx="16"
            cy="16"
            r="7"
            fill="none"
            stroke="#fff"
            strokeWidth="3.2"
          />
          <circle cx="16" cy="16" r="2.1" fill="#fff" />
        </>
      );
    case "polygon":
      return (
        <>
          <path
            d="M16 7.6 22.4 11.4v7.2L16 22.4 9.6 18.6v-7.2Z"
            fill="none"
            stroke="#fff"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="15" r="2.1" fill="#fff" />
        </>
      );
    case "avalanche":
      return <path d="M16 6.6 25.4 23.4h-5.2L16 15.8l-4.2 7.6H6.6Z" fill="#fff" />;
  }
}

function FallbackChainIcon({ chain }: { chain: ChainDefinition }) {
  const color = FAMILY_COLORS[chain.family];
  const isTestnet = chain.kind === "testnet";

  return (
    <svg viewBox="0 0 32 32" className="size-full" aria-hidden="true">
      <rect
        width="32"
        height="32"
        rx="9"
        fill={isTestnet ? "#131b2d" : color}
      />
      <g opacity={isTestnet ? 0.82 : 1}>
        <FamilyGlyph family={chain.family} />
      </g>
    </svg>
  );
}

export function ChainIcon({
  chain,
  className,
}: {
  chain: ChainDefinition;
  className?: string;
}) {
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const logoUrl = chain.logoUrl;
  const showLogo = Boolean(logoUrl) && failedLogoUrl !== logoUrl;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center",
        className ?? "size-6",
      )}
    >
      {showLogo && logoUrl ? (
        <Image
          src={logoUrl}
          alt=""
          width={64}
          height={64}
          unoptimized
          draggable={false}
          onError={() => setFailedLogoUrl(logoUrl)}
          className="size-full select-none object-contain"
        />
      ) : (
        <FallbackChainIcon chain={chain} />
      )}
      {chain.kind === "testnet" ? (
        <span className="pointer-events-none absolute -bottom-0.5 -right-0.5 size-2 rounded-full border-2 border-background bg-warning" />
      ) : null}
    </span>
  );
}
