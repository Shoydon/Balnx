"use client";

import { useCallback, useMemo, useState } from "react";
import type { Address } from "viem";

import { validateAddress } from "@/lib/validation/address";

export interface WalletAddressApi {
  value: string;
  address: Address | null;
  status: "empty" | "invalid" | "valid";
  error: string | null;
  pasteMessage: string | null;
  setValue: (value: string) => void;
  markTouched: () => void;
  clear: () => void;
  pasteFromClipboard: () => Promise<void>;
}

export function useWalletAddress(): WalletAddressApi {
  const [value, setRawValue] = useState("");
  const [touched, setTouched] = useState(false);
  const [pasteMessage, setPasteMessage] = useState<string | null>(null);

  const validation = useMemo(() => validateAddress(value), [value]);

  const address: Address | null =
    validation.status === "valid" ? validation.address : null;

  const error =
    validation.status === "invalid" && touched ? validation.message : pasteMessage;

  const setValue = useCallback((next: string) => {
    setRawValue(next);
    setPasteMessage(null);
  }, []);

  const markTouched = useCallback(() => setTouched(true), []);

  const clear = useCallback(() => {
    setRawValue("");
    setTouched(false);
    setPasteMessage(null);
  }, []);

  const pasteFromClipboard = useCallback(async () => {
    setPasteMessage(null);
    try {
      if (typeof navigator === "undefined" || !navigator.clipboard?.readText) {
        setPasteMessage(
          "Clipboard access is unavailable here. Paste manually with ⌘V / Ctrl+V.",
        );
        return;
      }
      const text = await navigator.clipboard.readText();
      const trimmed = text.trim();
      if (trimmed.length === 0) {
        setPasteMessage("Your clipboard is empty.");
        return;
      }
      setRawValue(trimmed);
      setTouched(true);
    } catch {
      setPasteMessage(
        "Clipboard access was blocked by the browser. Paste manually with ⌘V / Ctrl+V.",
      );
    }
  }, []);

  return {
    value,
    address,
    status: validation.status,
    error,
    pasteMessage,
    setValue,
    markTouched,
    clear,
    pasteFromClipboard,
  };
}
