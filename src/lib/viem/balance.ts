import type { Address, PublicClient } from "viem";

import type { ChainDefinition } from "@/types/chain";
import type { NativeHolding } from "@/types/portfolio";
import { formatTokenAmount } from "@/lib/utils/formatting";

export async function fetchNativeBalance(
  client: PublicClient,
  chain: ChainDefinition,
  address: Address,
): Promise<NativeHolding> {
  const balance = await client.getBalance({ address });
  const { name, symbol, decimals } = chain.nativeCurrency;

  return {
    name,
    symbol,
    decimals,
    balance,
    formattedBalance: formatTokenAmount(balance, decimals),
  };
}
