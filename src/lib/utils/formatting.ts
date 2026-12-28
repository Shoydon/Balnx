import { formatUnits } from "viem";

import type { EndpointSource } from "@/types/rpc";

function groupThousands(value: string): string {
  if (value.length <= 3) return value;
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** Full-precision decimal string without trailing zeros. */
export function formatExactUnits(value: bigint, decimals: number): string {
  const raw = formatUnits(value, decimals);
  if (!raw.includes(".")) return raw;
  return raw.replace(/0+$/, "").replace(/\.$/, "");
}

/**
 * Human-friendly token amount.
 * Tiny non-zero amounts are shown as `< 0.000001` at the default precision.
 */
export function formatTokenAmount(
  value: bigint,
  decimals: number,
  maxFractionDigits = 6,
): string {
  if (value === 0n) return "0";

  const raw = formatExactUnits(value, decimals);
  const [integerPart = "0", fractionPart = ""] = raw.split(".");

  if (integerPart === "0" && fractionPart.length > 0) {
    const leadingZeros = fractionPart.length - fractionPart.replace(/^0+/, "").length;
    if (leadingZeros >= maxFractionDigits) {
      return `< ${formatExactUnits(1n, maxFractionDigits)}`;
    }
  }

  const clipped = fractionPart.slice(0, maxFractionDigits).replace(/0+$/, "");
  const grouped = groupThousands(integerPart);
  return clipped.length > 0 ? `${grouped}.${clipped}` : grouped;
}

/** Approximate whole-token amount for client-side sorting only (never for USD). */
export function toApproximateNumber(value: bigint, decimals: number): number {
  if (value === 0n) return 0;
  const raw = formatExactUnits(value, decimals);
  const parsed = Number(raw);
  if (Number.isFinite(parsed)) return parsed;
  return Number.MAX_VALUE;
}

export function shortenAddress(value: string, head = 6, tail = 4): string {
  if (value.length <= head + tail + 1) return value;
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}

export function formatClockTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function formatRelativeTime(timestamp: number, now = Date.now()): string {
  const diffSeconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSeconds < 60) return "just now";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes} min${diffMinutes === 1 ? "" : "s"} ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} hr${diffHours === 1 ? "" : "s"} ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
}

export function formatLatency(milliseconds: number): string {
  if (milliseconds < 1000) return `${Math.round(milliseconds)} ms`;
  return `${(milliseconds / 1000).toFixed(2)} s`;
}

/** Returns the protocol + host so API keys embedded in URL paths never reach the UI. */
export function hostnameOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "unknown host";
  }
}

export function endpointSourceLabel(source: EndpointSource | undefined): string {
  switch (source) {
    case "public":
      return "Public RPC";
    case "paid-provider":
      return "Paid provider";
    case "per-chain":
      return "Per-chain RPC";
    default:
      return "RPC";
  }
}
