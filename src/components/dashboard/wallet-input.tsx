"use client";

import { CheckCircle2, CircleAlert, ClipboardPaste, Wallet, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { WalletAddressApi } from "@/hooks/use-wallet-address";
import { cn } from "@/lib/utils/cn";

export function WalletInput({ wallet }: { wallet: WalletAddressApi }) {
  return (
    <div className="space-y-1.5">
      <div className="relative">
        <Wallet className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="wallet-address"
          value={wallet.value}
          onChange={(event) => wallet.setValue(event.target.value)}
          onBlur={wallet.markTouched}
          placeholder="Paste an EVM wallet address (0x…)"
          aria-label="Wallet address"
          aria-invalid={wallet.status === "invalid"}
          aria-describedby="wallet-address-message"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="h-12 border-border bg-background/70 pl-10 pr-[8.75rem] font-mono text-sm sm:pr-[9rem] sm:text-[15px]"
        />
        <div className="absolute inset-y-0 right-1.5 flex items-center gap-1">
          {wallet.value.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="iconSm"
              onClick={wallet.clear}
              aria-label="Clear address"
              title="Clear address"
            >
              <X className="size-4" />
            </Button>
          ) : null}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void wallet.pasteFromClipboard()}
            title="Paste from clipboard"
            className="gap-1.5"
          >
            <ClipboardPaste className="size-3.5" />
            Paste
          </Button>
        </div>
      </div>

      <div
        id="wallet-address-message"
        aria-live="polite"
        className="min-h-5 px-1 text-xs"
      >
        {wallet.error ? (
          <p
            role="alert"
            className={cn(
              "flex items-start gap-1.5",
              wallet.pasteMessage ? "text-warning" : "text-destructive",
            )}
          >
            <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
            <span>{wallet.error}</span>
          </p>
        ) : wallet.status === "valid" ? (
          <p className="flex items-start gap-1.5 text-success">
            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
            <span>
              Valid EVM address · read-only lookup, no wallet connection required
            </span>
          </p>
        ) : (
          <p className="text-muted-foreground">
            Wallet addresses are public blockchain data. Paste any EVM address to
            inspect it.
          </p>
        )}
      </div>
    </div>
  );
}
