import type { ChainFamily, ChainKind } from "@/types/chain";

export const TRUSTWALLET_ASSETS_BASE =
  "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains";

export const BASE_LOGO_URL =
  "https://raw.githubusercontent.com/base/brand-kit/main/logo/TheSquare/Digital/Base_square_blue.svg";

const TRUSTWALLET_CHAIN_SLUGS: Record<ChainFamily, string> = {
  ethereum: "ethereum",
  base: "base",
  arbitrum: "arbitrum",
  optimism: "optimism",
  polygon: "polygon",
  avalanche: "avalanchec",
};

export function trustWalletChainLogo(slug: string): string {
  return `${TRUSTWALLET_ASSETS_BASE}/${slug}/info/logo.png`;
}

const NATIVE_ASSET_LOGOS: Record<string, string> = {
  ETH: trustWalletChainLogo("ethereum"),
  POL: trustWalletChainLogo("polygon"),
  AVAX: trustWalletChainLogo("avalanchec"),
};

/** Logo for a native gas asset, independent of which chain it is held on. */
export function nativeAssetLogo(symbol: string): string | null {
  return NATIVE_ASSET_LOGOS[symbol.toUpperCase()] ?? null;
}

/**
 * Token logos follow Trust Wallet's deterministic asset path:
 * blockchains/<chain>/assets/<contract>/logo.png. Returns null for testnets,
 * where the repo has little coverage, so the UI shows a monogram instead.
 */
export function trustWalletTokenLogo(
  chain: { family?: ChainFamily; kind: ChainKind },
  tokenAddress: string,
): string | null {
  if (chain.kind !== "mainnet" || !chain.family) return null;
  const slug = TRUSTWALLET_CHAIN_SLUGS[chain.family];
  return `${TRUSTWALLET_ASSETS_BASE}/${slug}/assets/${tokenAddress}/logo.png`;
}
