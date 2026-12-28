"use client";

import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRelativeTime } from "@/hooks/use-relative-time";
import { formatClockTime } from "@/lib/utils/formatting";
import { cn } from "@/lib/utils/cn";

export const AUTO_REFRESH_OPTIONS = [0, 15_000, 30_000, 60_000] as const;

interface RefreshControlsProps {
  isFetching: boolean;
  lastRefreshedAt: number | null;
  autoRefreshMs: number;
  onAutoRefreshChange: (value: number) => void;
  onRefresh: () => void;
}

export function RefreshControls({
  isFetching,
  lastRefreshedAt,
  autoRefreshMs,
  onAutoRefreshChange,
  onRefresh,
}: RefreshControlsProps) {
  const relativeRefreshed = useRelativeTime(lastRefreshedAt);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div
        className="flex items-center gap-2 text-xs text-muted-foreground"
        aria-live="polite"
      >
        <span
          className={cn(
            "size-1.5 shrink-0 rounded-full",
            isFetching ? "animate-pulse bg-primary" : "bg-success",
          )}
        />
        {isFetching ? (
          "Updating balances…"
        ) : lastRefreshedAt ? (
          <span title={`Last refreshed at ${formatClockTime(lastRefreshedAt)}`}>
            Last refreshed {relativeRefreshed}
          </span>
        ) : (
          "Not fetched yet"
        )}
      </div>

      <div className="ml-auto flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="hidden sm:inline">Auto refresh</span>
          <Select
            value={String(autoRefreshMs)}
            onValueChange={(value) => onAutoRefreshChange(Number(value))}
          >
            <SelectTrigger
              aria-label="Auto refresh interval"
              className="h-8 w-[7.5rem] text-xs"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">Off</SelectItem>
              <SelectItem value="15000">Every 15s</SelectItem>
              <SelectItem value="30000">Every 30s</SelectItem>
              <SelectItem value="60000">Every 60s</SelectItem>
            </SelectContent>
          </Select>
        </label>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isFetching}
          className="gap-1.5"
        >
          <RefreshCw
            className={cn("size-3.5", isFetching && "animate-spin")}
          />
          Refresh
        </Button>
      </div>
    </div>
  );
}
