import { Badge } from "@/components/ui/badge";
import type { ChainKind } from "@/types/chain";
import { cn } from "@/lib/utils/cn";

export function ChainKindBadge({
  kind,
  className,
}: {
  kind: ChainKind;
  className?: string;
}) {
  return (
    <Badge
      variant={kind === "mainnet" ? "default" : "warning"}
      className={cn(className)}
    >
      {kind === "mainnet" ? "Mainnet" : "Testnet"}
    </Badge>
  );
}
