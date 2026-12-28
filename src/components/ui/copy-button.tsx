"use client";

import { Check, Copy } from "lucide-react";

import { Button, type ButtonProps } from "@/components/ui/button";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { cn } from "@/lib/utils/cn";

interface CopyButtonProps extends Omit<ButtonProps, "onClick" | "children"> {
  value: string;
  label?: string;
  showLabel?: boolean;
}

export function CopyButton({
  value,
  label = "Copy",
  showLabel = false,
  variant = "ghost",
  size = "iconSm",
  className,
  ...props
}: CopyButtonProps) {
  const { copy, copied } = useCopyToClipboard();

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={() => void copy(value)}
      aria-label={copied ? "Copied" : label}
      title={copied ? "Copied" : label}
      className={cn(className)}
      {...props}
    >
      {copied ? (
        <Check className="size-3.5 text-success" />
      ) : (
        <Copy className="size-3.5" />
      )}
      {showLabel ? <span>{copied ? "Copied" : label}</span> : null}
    </Button>
  );
}
