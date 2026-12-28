"use client";

import { useEffect, useState } from "react";

import { formatRelativeTime } from "@/lib/utils/formatting";

/**
 * Returns a relative label like "5 mins ago" and re-renders on every
 * wall-clock minute boundary while a timestamp is present.
 */
export function useRelativeTime(timestamp: number | null): string {
  const enabled = timestamp !== null;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!enabled) return;

    const update = () => setNow(Date.now());
    const msToNextMinute = 60_000 - (Date.now() % 60_000);
    let intervalId: number | undefined;

    const timeoutId = window.setTimeout(() => {
      update();
      intervalId = window.setInterval(update, 60_000);
    }, msToNextMinute);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [enabled]);

  if (timestamp === null) return "—";
  return formatRelativeTime(timestamp, now);
}
