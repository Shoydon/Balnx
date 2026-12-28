"use client";

import { useState } from "react";
import Image from "next/image";
import type { Address } from "viem";

import {
  nativeAssetLogo,
  trustWalletTokenLogo,
} from "@/config/logo-sources";
import type { ChainDefinition } from "@/types/chain";
import { cn } from "@/lib/utils/cn";

export function TokenIcon({
  chain,
  address,
  symbol,
  native = false,
  className,
}: {
  chain: ChainDefinition | undefined;
  address?: Address;
  symbol: string;
  /** Native gas assets use their own logo (e.g. ETH everywhere) instead of a chain icon. */
  native?: boolean;
  className?: string;
}) {
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const logoUrl = native
    ? nativeAssetLogo(symbol)
    : chain && address
      ? trustWalletTokenLogo(chain, address)
      : null;
  const showLogo = Boolean(logoUrl) && failedLogoUrl !== logoUrl;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border/70 bg-secondary/60 text-[10px] font-semibold uppercase text-foreground",
        className,
      )}
    >
      {showLogo && logoUrl ? (
        <Image
          src={logoUrl}
          alt=""
          width={56}
          height={56}
          unoptimized
          draggable={false}
          onError={() => setFailedLogoUrl(logoUrl)}
          className="size-full select-none object-contain"
        />
      ) : (
        <span>{symbol.slice(0, 2)}</span>
      )}
    </span>
  );
}
