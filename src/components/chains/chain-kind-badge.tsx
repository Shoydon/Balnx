import { Badge } from "@/components/ui/badge";
import type { ChainKind } from "@/types/chain";
import { cn } from "@/lib/utils/cn";

const KIND_LABELS: Record<ChainKind, string> = {
  mainnet: "Mainnet",
  testnet: "Testnet",
  custom: "Custom",
};

const KIND_VARIANTS: Record<ChainKind, "default" | "warning" | "outline"> = {
  mainnet: "default",
  testnet: "warning",
  custom: "outline",
};

export function ChainKindBadge({
  kind,
  className,
}: {
  kind: ChainKind;
  className?: string;
}) {
  return (
    <Badge variant={KIND_VARIANTS[kind]} className={cn(className)}>
      {KIND_LABELS[kind]}
    </Badge>
  );
}
