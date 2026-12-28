"use client";

import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  CircleAlert,
  Layers,
  Loader2,
  ShieldCheck,
  Trash2,
} from "lucide-react";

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
import { Textarea } from "@/components/ui/textarea";
import { customChainToDefinition } from "@/config/chains";
import type {
  ChainDefinition,
  CustomChainRecord,
  CustomChainSaveResult,
} from "@/types/chain";
import {
  createEmptyCustomChainForm,
  customChainToFormValues,
  parseCustomChainForm,
  type CustomChainField,
  type CustomChainFormErrors,
  type CustomChainFormValues,
} from "@/lib/validation/custom-chain";
import { verifyRpcEndpointChainIds } from "@/lib/viem/rpc-health";
import { cn } from "@/lib/utils/cn";

interface CustomNetworkSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingChain: ChainDefinition | null;
  existingCustomIds: number[];
  onSave: (input: CustomChainRecord) => CustomChainSaveResult;
  onRemove?: () => void;
}

function chainToRecord(chain: ChainDefinition): CustomChainRecord {
  return {
    id: chain.id,
    name: chain.name,
    rpcUrls: chain.rpcUrls,
    blockExplorerUrl: chain.blockExplorerUrl,
    nativeCurrency: chain.nativeCurrency,
  };
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs text-destructive"
        >
          {error}
        </p>
      ) : hint ? (
        <p
          id={`${id}-hint`}
          className="text-[11px] leading-relaxed text-muted-foreground"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function CustomNetworkSheet({
  open,
  onOpenChange,
  editingChain,
  existingCustomIds,
  onSave,
  onRemove,
}: CustomNetworkSheetProps) {
  const editingId = editingChain?.id ?? null;
  const [values, setValues] = useState<CustomChainFormValues>(() =>
    editingChain
      ? customChainToFormValues(chainToRecord(editingChain))
      : createEmptyCustomChainForm(),
  );
  const [errors, setErrors] = useState<CustomChainFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const updateField = (field: CustomChainField, value: string) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    setFormError(null);
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (verifying) return;

    const parsed = parseCustomChainForm(values, {
      existingCustomIds,
      editingId,
    });
    if (!parsed.ok) {
      setErrors(parsed.errors);
      setFormError(null);
      return;
    }

    setErrors({});
    setFormError(null);
    setVerifying(true);

    const draftChain = customChainToDefinition(parsed.value);
    const verification = await verifyRpcEndpointChainIds(
      draftChain,
      parsed.value.rpcUrls,
    );
    if (!verification.ok) {
      setVerifying(false);
      setFormError(verification.message);
      return;
    }

    const saved = onSave(parsed.value);
    setVerifying(false);
    if (!saved.ok) {
      setFormError(saved.message);
      return;
    }
    onOpenChange(false);
  };

  const handleRemove = () => {
    if (!editingChain || !onRemove) return;
    onRemove();
    onOpenChange(false);
  };

  const fieldDescribedBy = (field: CustomChainField, id: string) =>
    errors[field] ? `${id}-error` : undefined;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Layers className="size-5 text-primary" />
            {editingChain ? "Edit custom network" : "Add custom network"}
          </SheetTitle>
          <SheetDescription>
            Define any EVM-compatible network. Custom networks are saved in this
            browser and appear alongside the built-in mainnets and testnets.
          </SheetDescription>
        </SheetHeader>

        <SheetBody>
          <form
            id="custom-network-form"
            onSubmit={(event) => void handleSubmit(event)}
            noValidate
            className="space-y-5"
          >
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
                <Field id="custom-network-name" label="Network name" error={errors.name}>
                  <Input
                    id="custom-network-name"
                    value={values.name}
                    onChange={(event) => updateField("name", event.target.value)}
                    placeholder="e.g. Polygon zkEVM"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={fieldDescribedBy("name", "custom-network-name")}
                    autoComplete="off"
                    className={cn(
                      errors.name && "border-destructive",
                    )}
                  />
                </Field>
                <Field id="custom-network-chain-id" label="Chain ID" error={errors.chainId}>
                  <Input
                    id="custom-network-chain-id"
                    value={values.chainId}
                    onChange={(event) =>
                      updateField("chainId", event.target.value)
                    }
                    placeholder="e.g. 1101"
                    inputMode="numeric"
                    aria-invalid={Boolean(errors.chainId)}
                    aria-describedby={fieldDescribedBy(
                      "chainId",
                      "custom-network-chain-id",
                    )}
                    autoComplete="off"
                    className={cn(
                      "font-mono",
                      errors.chainId && "border-destructive",
                    )}
                  />
                </Field>
              </div>

              <Field
                id="custom-network-explorer"
                label="Block explorer URL"
                error={errors.blockExplorerUrl}
              >
                <Input
                  id="custom-network-explorer"
                  value={values.blockExplorerUrl}
                  onChange={(event) =>
                    updateField("blockExplorerUrl", event.target.value)
                  }
                  placeholder="https://explorer.example.com"
                  aria-invalid={Boolean(errors.blockExplorerUrl)}
                  aria-describedby={fieldDescribedBy(
                    "blockExplorerUrl",
                    "custom-network-explorer",
                  )}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className={cn(
                    "font-mono text-xs sm:text-sm",
                    errors.blockExplorerUrl && "border-destructive",
                  )}
                />
              </Field>

              <Field
                id="custom-network-rpc"
                label="RPC URL(s)"
                error={errors.rpcUrls}
                hint="One URL per line. Tried in order; each is checked with eth_chainId before saving."
              >
                <Textarea
                  id="custom-network-rpc"
                  value={values.rpcUrls}
                  onChange={(event) => updateField("rpcUrls", event.target.value)}
                  placeholder={"https://rpc.example.com\nhttps://backup.example.com"}
                  aria-invalid={Boolean(errors.rpcUrls)}
                  aria-describedby={fieldDescribedBy(
                    "rpcUrls",
                    "custom-network-rpc",
                  )}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className={cn(
                    "font-mono text-xs",
                    errors.rpcUrls && "border-destructive",
                  )}
                />
              </Field>
            </div>

            <div className="space-y-2.5 border-t border-border/70 pt-4">
              <div className="space-y-0.5">
                <h3 className="text-sm font-semibold text-foreground">
                  Native currency
                </h3>
                <p className="text-xs text-muted-foreground">
                  Used to format the network&apos;s native gas balance.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_8rem_7rem]">
                <Field
                  id="custom-network-native-name"
                  label="Name"
                  error={errors.nativeName}
                >
                  <Input
                    id="custom-network-native-name"
                    value={values.nativeName}
                    onChange={(event) =>
                      updateField("nativeName", event.target.value)
                    }
                    placeholder="e.g. Ether"
                    aria-invalid={Boolean(errors.nativeName)}
                    aria-describedby={fieldDescribedBy(
                      "nativeName",
                      "custom-network-native-name",
                    )}
                    autoComplete="off"
                    className={cn(errors.nativeName && "border-destructive")}
                  />
                </Field>
                <Field
                  id="custom-network-native-symbol"
                  label="Symbol"
                  error={errors.nativeSymbol}
                >
                  <Input
                    id="custom-network-native-symbol"
                    value={values.nativeSymbol}
                    onChange={(event) =>
                      updateField("nativeSymbol", event.target.value)
                    }
                    placeholder="e.g. ETH"
                    aria-invalid={Boolean(errors.nativeSymbol)}
                    aria-describedby={fieldDescribedBy(
                      "nativeSymbol",
                      "custom-network-native-symbol",
                    )}
                    autoComplete="off"
                    className={cn(
                      "font-mono",
                      errors.nativeSymbol && "border-destructive",
                    )}
                  />
                </Field>
                <Field
                  id="custom-network-native-decimals"
                  label="Decimals"
                  error={errors.nativeDecimals}
                >
                  <Input
                    id="custom-network-native-decimals"
                    value={values.nativeDecimals}
                    onChange={(event) =>
                      updateField("nativeDecimals", event.target.value)
                    }
                    placeholder="18"
                    inputMode="numeric"
                    aria-invalid={Boolean(errors.nativeDecimals)}
                    aria-describedby={fieldDescribedBy(
                      "nativeDecimals",
                      "custom-network-native-decimals",
                    )}
                    autoComplete="off"
                    className={cn(
                      "font-mono",
                      errors.nativeDecimals && "border-destructive",
                    )}
                  />
                </Field>
              </div>
            </div>

            {formError ? (
              <p
                role="alert"
                className="flex items-start gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-xs leading-relaxed text-destructive"
              >
                <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
                <span>{formError}</span>
              </p>
            ) : null}

            {verifying ? (
              <p
                role="status"
                className="flex items-center gap-1.5 text-xs text-muted-foreground"
              >
                <Loader2 className="size-3.5 animate-spin" />
                Verifying RPC endpoints with eth_chainId…
              </p>
            ) : null}

            <div className="flex items-start gap-2 rounded-lg border border-border/70 bg-secondary/35 px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
              <p>
                Saving verifies each RPC URL with eth_chainId and rejects
                endpoints that report a different chain ID or fail to respond.
                Custom network definitions are stored in this browser.
              </p>
            </div>
          </form>
        </SheetBody>

        <SheetFooter>
          {editingChain && onRemove ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRemove}
              className="gap-1.5 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="size-3.5" />
              Remove network
            </Button>
          ) : null}
          <SheetClose asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ml-auto"
            >
              Cancel
            </Button>
          </SheetClose>
          <Button
            type="submit"
            form="custom-network-form"
            size="sm"
            disabled={verifying}
            className="gap-1.5"
          >
            {verifying ? <Loader2 className="size-3.5 animate-spin" /> : null}
            {verifying
              ? "Checking RPC…"
              : editingChain
                ? "Verify & save"
                : "Verify & add"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
