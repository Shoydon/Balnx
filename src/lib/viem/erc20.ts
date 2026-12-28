import { erc20Abi, type Address, type PublicClient } from "viem";

import type { RpcErrorKind } from "@/types/rpc";
import type {
  TokenHolding,
  TokenReadError,
  TokenSource,
} from "@/types/token";
import {
  classifyRpcError,
  isEndpointFailure,
  sanitizeErrorMessage,
} from "@/lib/viem/errors";
import { formatTokenAmount, shortenAddress } from "@/lib/utils/formatting";

export interface Erc20ReadRequest {
  chainId: number;
  address: Address;
  source: TokenSource;
  /** Curated fallback metadata, used only when an optional getter fails. */
  fallback?: {
    name: string;
    symbol: string;
    decimals: number;
  };
}

export interface Erc20ReadResult {
  holdings: TokenHolding[];
  errors: TokenReadError[];
}

type CallOutcome =
  | { status: "success"; result: unknown }
  | { status: "failure"; error: unknown };

const TOKENS_PER_MULTICALL = 12;

function isSuccess(
  outcome: CallOutcome | undefined,
): outcome is { status: "success"; result: unknown } {
  return outcome?.status === "success";
}

function toDecodedString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length === 0) return null;
  return cleaned.slice(0, 64);
}

function toDecimals(value: unknown): number | null {
  if (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 255
  ) {
    return value;
  }
  if (typeof value === "bigint" && value >= 0n && value <= 255n) {
    return Number(value);
  }
  return null;
}

function toBalance(value: unknown): bigint | null {
  if (typeof value === "bigint" && value >= 0n) return value;
  return null;
}

function tokenErrorMessage(error: unknown, kindFallback: RpcErrorKind): {
  kind: RpcErrorKind;
  message: string;
} {
  if (isEndpointFailure(classifyRpcError(error).kind)) {
    // Let the router decide whether to fall back to another endpoint.
    throw error;
  }
  const info = classifyRpcError(error);
  return {
    kind: info.kind === "unknown" ? kindFallback : info.kind,
    message: sanitizeErrorMessage(info.message),
  };
}

function buildHolding(
  request: Erc20ReadRequest,
  balance: bigint,
  decimals: number,
  symbol: string | null,
  name: string | null,
): TokenHolding {
  const finalSymbol =
    symbol ?? request.fallback?.symbol ?? shortenAddress(request.address, 4, 4);
  const finalName = name ?? request.fallback?.name ?? finalSymbol;

  return {
    chainId: request.chainId,
    address: request.address,
    name: finalName,
    symbol: finalSymbol,
    decimals,
    balance,
    formattedBalance: formatTokenAmount(balance, decimals),
    source: request.source,
  };
}

function tokenFailure(
  request: Erc20ReadRequest,
  kind: RpcErrorKind,
  message: string,
): TokenReadError {
  return {
    chainId: request.chainId,
    address: request.address,
    source: request.source,
    kind,
    message,
  };
}

async function readChunkWithMulticall(
  client: PublicClient,
  holder: Address,
  chunk: Erc20ReadRequest[],
): Promise<readonly CallOutcome[] | null> {
  const contracts = chunk.flatMap((request) => [
    {
      address: request.address,
      abi: erc20Abi,
      functionName: "balanceOf" as const,
      args: [holder] as const,
    },
    { address: request.address, abi: erc20Abi, functionName: "decimals" as const },
    { address: request.address, abi: erc20Abi, functionName: "symbol" as const },
    { address: request.address, abi: erc20Abi, functionName: "name" as const },
  ]);

  try {
    const results = await client.multicall({
      contracts,
      allowFailure: true,
    });
    return results as unknown as readonly CallOutcome[];
  } catch (error) {
    const info = classifyRpcError(error);
    if (
      info.kind === "contract_error" ||
      info.kind === "unsupported_method" ||
      info.kind === "invalid_params"
    ) {
      // Multicall is unavailable on this endpoint; read each token directly.
      return null;
    }
    throw error;
  }
}

function parseMulticallChunk(
  chunk: Erc20ReadRequest[],
  outcomes: readonly CallOutcome[],
): Erc20ReadResult {
  const holdings: TokenHolding[] = [];
  const errors: TokenReadError[] = [];

  chunk.forEach((request, index) => {
    const offset = index * 4;
    const balanceOutcome = outcomes[offset];
    const decimalsOutcome = outcomes[offset + 1];
    const symbolOutcome = outcomes[offset + 2];
    const nameOutcome = outcomes[offset + 3];

    for (const outcome of [balanceOutcome, decimalsOutcome, symbolOutcome, nameOutcome]) {
      if (outcome?.status === "failure") {
        // Transport-level failures inside an item must bubble up for fallback.
        if (isEndpointFailure(classifyRpcError(outcome.error).kind)) {
          throw outcome.error;
        }
      }
    }

    const balance = isSuccess(balanceOutcome)
      ? toBalance(balanceOutcome.result)
      : null;
    if (balance === null) {
      const kind: RpcErrorKind = "contract_error";
      errors.push(
        tokenFailure(
          request,
          kind,
          "balanceOf(address) failed — the token may not implement ERC-20 or the call reverted.",
        ),
      );
      return;
    }

    const decimals =
      (isSuccess(decimalsOutcome) ? toDecimals(decimalsOutcome.result) : null) ??
      request.fallback?.decimals ??
      null;
    if (decimals === null) {
      errors.push(
        tokenFailure(
          request,
          "contract_error",
          "decimals() failed or returned an unsupported value — the token may not implement ERC-20.",
        ),
      );
      return;
    }

    const symbol = isSuccess(symbolOutcome)
      ? toDecodedString(symbolOutcome.result)
      : null;
    const name = isSuccess(nameOutcome) ? toDecodedString(nameOutcome.result) : null;

    holdings.push(buildHolding(request, balance, decimals, symbol, name));
  });

  return { holdings, errors };
}

async function readTokenIndividually(
  client: PublicClient,
  holder: Address,
  request: Erc20ReadRequest,
): Promise<{ holding?: TokenHolding; error?: TokenReadError }> {
  let balanceRaw: unknown;
  let decimalsRaw: unknown;

  try {
    const [balanceValue, decimalsValue] = await Promise.all([
      client.readContract({
        address: request.address,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [holder],
      }),
      client.readContract({
        address: request.address,
        abi: erc20Abi,
        functionName: "decimals",
      }),
    ]);
    balanceRaw = balanceValue;
    decimalsRaw = decimalsValue;
  } catch (error) {
    const info = tokenErrorMessage(error, "contract_error");
    return { error: tokenFailure(request, info.kind, info.message) };
  }

  const balance = toBalance(balanceRaw);
  if (balance === null) {
    return {
      error: tokenFailure(
        request,
        "contract_error",
        "balanceOf(address) returned an unsupported value.",
      ),
    };
  }

  const decimals = toDecimals(decimalsRaw) ?? request.fallback?.decimals ?? null;
  if (decimals === null) {
    return {
      error: tokenFailure(
        request,
        "contract_error",
        "decimals() failed or returned an unsupported value.",
      ),
    };
  }

  let symbol: string | null = null;
  let name: string | null = null;

  try {
    const [symbolOutcome, nameOutcome] = await Promise.all([
      client
        .readContract({
          address: request.address,
          abi: erc20Abi,
          functionName: "symbol",
        })
        .then((value) => ({ ok: true as const, value }))
        .catch((error: unknown) => {
          if (isEndpointFailure(classifyRpcError(error).kind)) throw error;
          return { ok: false as const, value: null };
        }),
      client
        .readContract({
          address: request.address,
          abi: erc20Abi,
          functionName: "name",
        })
        .then((value) => ({ ok: true as const, value }))
        .catch((error: unknown) => {
          if (isEndpointFailure(classifyRpcError(error).kind)) throw error;
          return { ok: false as const, value: null };
        }),
    ]);
    symbol = symbolOutcome.ok ? toDecodedString(symbolOutcome.value) : null;
    name = nameOutcome.ok ? toDecodedString(nameOutcome.value) : null;
  } catch (error) {
    const info = tokenErrorMessage(error, "contract_error");
    return { error: tokenFailure(request, info.kind, info.message) };
  }

  return { holding: buildHolding(request, balance, decimals, symbol, name) };
}

/**
 * Fetches ERC-20 balances and metadata for the provided token requests.
 *
 * The holder's full token list cannot be enumerated over plain RPC; callers pass
 * the curated list plus any user-imported contracts. A failing token never
 * discards the others; endpoint failures are rethrown so the router can fall back.
 */
export async function fetchErc20Holdings(params: {
  client: PublicClient;
  holder: Address;
  requests: Erc20ReadRequest[];
}): Promise<Erc20ReadResult> {
  const { client, holder, requests } = params;
  if (requests.length === 0) return { holdings: [], errors: [] };

  const holdings: TokenHolding[] = [];
  const errors: TokenReadError[] = [];

  for (let start = 0; start < requests.length; start += TOKENS_PER_MULTICALL) {
    const chunk = requests.slice(start, start + TOKENS_PER_MULTICALL);
    const outcomes = await readChunkWithMulticall(client, holder, chunk);

    if (outcomes !== null) {
      const parsed = parseMulticallChunk(chunk, outcomes);
      holdings.push(...parsed.holdings);
      errors.push(...parsed.errors);
      continue;
    }

    for (const request of chunk) {
      const single = await readTokenIndividually(client, holder, request);
      if (single.holding) holdings.push(single.holding);
      if (single.error) errors.push(single.error);
    }
  }

  return { holdings, errors };
}
