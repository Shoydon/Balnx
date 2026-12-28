import {
  getExplorerAddressUrl,
  getExplorerTokenUrl,
  resolveChainById,
} from "@/config/chains";
import type { ChainDefinition } from "@/types/chain";
import type { ChainPortfolioResult, HoldingRow } from "@/types/portfolio";
import { toApproximateNumber } from "@/lib/utils/formatting";

export function buildHoldingRows(
  results: ChainPortfolioResult[],
): HoldingRow[] {
  const rows: HoldingRow[] = [];

  for (const result of results) {
    rows.push({
      id: `${result.chainId}:native`,
      chainId: result.chainId,
      type: "native",
      name: result.native.name,
      symbol: result.native.symbol,
      decimals: result.native.decimals,
      balance: result.native.balance,
      formattedBalance: result.native.formattedBalance,
      approximateAmount: toApproximateNumber(
        result.native.balance,
        result.native.decimals,
      ),
    });

    for (const token of result.tokens) {
      rows.push({
        id: `${result.chainId}:${token.address.toLowerCase()}`,
        chainId: result.chainId,
        type: "erc20",
        name: token.name,
        symbol: token.symbol,
        contractAddress: token.address,
        decimals: token.decimals,
        balance: token.balance,
        formattedBalance: token.formattedBalance,
        approximateAmount: toApproximateNumber(token.balance, token.decimals),
        source: token.source,
      });
    }
  }

  return rows;
}

export function explorerUrlForHolding(
  row: HoldingRow,
  walletAddress: string,
  extraChains: readonly ChainDefinition[] = [],
): string | null {
  const chain = resolveChainById(row.chainId, extraChains);
  if (!chain) return null;
  if (row.type === "native") {
    return getExplorerAddressUrl(chain, walletAddress);
  }
  if (!row.contractAddress) return null;
  return getExplorerTokenUrl(chain, row.contractAddress);
}
