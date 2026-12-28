import type { PublicClient } from "viem";

import { resolveChainById } from "@/config/chains";
import { resolvePaidEndpoint } from "@/config/providers";
import type { ChainDefinition } from "@/types/chain";
import type {
  ConnectionTestResult,
  RpcAttempt,
  RpcSettings,
} from "@/types/rpc";
import {
  RPC_FALLBACK_BACKOFF_MS,
  createClientForEndpoint,
} from "@/lib/viem/clients";
import {
  RpcRouterError,
  canFallbackToNextEndpoint,
  classifyRpcError,
} from "@/lib/viem/errors";
import {
  makeCandidate,
  probeEndpoint,
  type EndpointCandidate,
} from "@/lib/viem/rpc-health";
import { delay, isAbortError } from "@/lib/utils/concurrency";

export type ConnectionTarget = "auto" | "paid" | "public";

export interface RpcRouterOptions {
  signal?: AbortSignal;
  /** Additional chains beyond the built-in registry (custom networks). */
  chains?: readonly ChainDefinition[];
}

export interface FallbackSuccess<T> {
  value: T;
  endpoint: EndpointCandidate;
  attempts: RpcAttempt[];
  fallbackUsed: boolean;
}

export interface RpcRouter {
  /** Returns a verified public client for the chain using the configured strategy. */
  getClient(chainId: number): Promise<PublicClient>;
  /** Runs a task against the first working endpoint, falling back per strategy. */
  executeWithFallback<T>(
    chainId: number,
    task: (client: PublicClient, endpoint: EndpointCandidate) => Promise<T>,
  ): Promise<FallbackSuccess<T>>;
  /** Tests connectivity and chain ID for an endpoint target. */
  testConnection(
    chainId: number,
    target?: ConnectionTarget,
  ): Promise<ConnectionTestResult>;
}

export function buildEndpointCandidates(
  chain: ChainDefinition,
  settings: Pick<RpcSettings, "strategy" | "provider" | "apiKey" | "perChainUrls">,
  target: ConnectionTarget = "auto",
): EndpointCandidate[] {
  const publicCandidates = chain.rpcUrls.map((url) =>
    makeCandidate(url, "public"),
  );
  const paid = resolvePaidEndpoint(chain.id, settings);
  const paidCandidates: EndpointCandidate[] = paid
    ? [makeCandidate(paid.url, paid.source)]
    : [];

  const ordered: EndpointCandidate[] = [];
  if (target === "public") {
    ordered.push(...publicCandidates);
  } else if (target === "paid") {
    ordered.push(...paidCandidates);
  } else if (settings.strategy === "free-first") {
    ordered.push(...publicCandidates, ...paidCandidates);
  } else {
    ordered.push(...paidCandidates);
  }

  const seen = new Set<string>();
  return ordered.filter((candidate) => {
    const key = candidate.url.trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function unconfiguredError(chain: ChainDefinition): RpcRouterError {
  return new RpcRouterError({
    kind: "unconfigured",
    message: `No paid RPC endpoint is configured for ${chain.name}. Add a provider API key or a per-chain URL in RPC settings.`,
    chainId: chain.id,
  });
}

class RpcRouterImpl implements RpcRouter {
  private readonly settings: RpcSettings;
  private readonly signal?: AbortSignal;
  private readonly chains: readonly ChainDefinition[];
  private readonly secrets: string[];
  private readonly clients = new Map<string, PublicClient>();
  private readonly verifiedUrls = new Set<string>();

  constructor(settings: RpcSettings, options: RpcRouterOptions = {}) {
    this.settings = settings;
    this.signal = options.signal;
    this.chains = options.chains ?? [];
    this.secrets = [
      settings.apiKey.trim(),
      ...Object.values(settings.perChainUrls).map((url) => url.trim()),
    ].filter((value) => value.length >= 4);
  }

  private throwIfAborted(): void {
    if (this.signal?.aborted) {
      throw new DOMException("The operation was aborted.", "AbortError");
    }
  }

  private clientFor(
    chain: ChainDefinition,
    candidate: EndpointCandidate,
  ): PublicClient {
    const existing = this.clients.get(candidate.url);
    if (existing) return existing;
    const client = createClientForEndpoint(chain, candidate.url);
    this.clients.set(candidate.url, client);
    return client;
  }

  private async ensureEndpoint(
    chain: ChainDefinition,
    candidate: EndpointCandidate,
  ): Promise<PublicClient> {
    const client = this.clientFor(chain, candidate);
    if (this.verifiedUrls.has(candidate.url)) return client;

    const reportedChainId = await client.getChainId();
    if (reportedChainId !== chain.id) {
      throw new RpcRouterError({
        kind: "chain_mismatch",
        message: `Chain ID mismatch: ${candidate.host} reports chain ${reportedChainId}, but ${chain.name} is chain ${chain.id}.`,
        chainId: chain.id,
      });
    }
    this.verifiedUrls.add(candidate.url);
    return client;
  }

  private toRouterError(
    error: unknown,
    chain: ChainDefinition,
    candidate: EndpointCandidate,
    attempts: RpcAttempt[],
  ): RpcRouterError {
    if (isAbortError(error)) {
      return new RpcRouterError({
        kind: "aborted",
        message: "The request was canceled.",
        chainId: chain.id,
        attempts,
      });
    }
    if (error instanceof RpcRouterError) {
      return new RpcRouterError({
        kind: error.kind,
        message: error.message,
        chainId: chain.id,
        attempts,
      });
    }
    const classified = classifyRpcError(error, {
      host: candidate.host,
      secrets: this.secrets,
    });
    return new RpcRouterError({
      kind: classified.kind,
      message: classified.message,
      chainId: chain.id,
      attempts,
    });
  }

  private requireChain(chainId: number): ChainDefinition {
    const chain = resolveChainById(chainId, this.chains);
    if (!chain) {
      throw new RpcRouterError({
        kind: "unsupported_chain",
        message: `Chain ${chainId} is not supported by this build of Balnx.`,
        chainId,
      });
    }
    return chain;
  }

  async getClient(chainId: number): Promise<PublicClient> {
    this.throwIfAborted();
    const chain = this.requireChain(chainId);
    const candidates = buildEndpointCandidates(chain, this.settings);
    if (candidates.length === 0) throw unconfiguredError(chain);

    const attempts: RpcAttempt[] = [];
    let lastError: RpcRouterError | null = null;

    for (let index = 0; index < candidates.length; index += 1) {
      this.throwIfAborted();
      const candidate = candidates[index]!;
      attempts.push({ source: candidate.source, host: candidate.host });
      try {
        return await this.ensureEndpoint(chain, candidate);
      } catch (error) {
        const routerError = this.toRouterError(error, chain, candidate, attempts);
        lastError = routerError;
        if (this.signal?.aborted) throw routerError;
        if (
          !canFallbackToNextEndpoint(routerError.kind, candidate.source) ||
          index === candidates.length - 1
        ) {
          throw routerError;
        }
        await delay(RPC_FALLBACK_BACKOFF_MS);
      }
    }

    throw (
      lastError ??
      new RpcRouterError({
        kind: "unknown",
        message: "No RPC endpoint could be reached.",
        chainId,
        attempts,
      })
    );
  }

  async executeWithFallback<T>(
    chainId: number,
    task: (client: PublicClient, endpoint: EndpointCandidate) => Promise<T>,
  ): Promise<FallbackSuccess<T>> {
    this.throwIfAborted();
    const chain = this.requireChain(chainId);
    const candidates = buildEndpointCandidates(chain, this.settings);
    if (candidates.length === 0) throw unconfiguredError(chain);

    const attempts: RpcAttempt[] = [];

    for (let index = 0; index < candidates.length; index += 1) {
      this.throwIfAborted();
      const candidate = candidates[index]!;
      attempts.push({ source: candidate.source, host: candidate.host });

      try {
        const client = await this.ensureEndpoint(chain, candidate);
        this.throwIfAborted();
        const value = await task(client, candidate);
        this.throwIfAborted();
        return {
          value,
          endpoint: candidate,
          attempts: [...attempts],
          fallbackUsed: attempts.length > 1,
        };
      } catch (error) {
        const routerError = this.toRouterError(error, chain, candidate, attempts);
        if (this.signal?.aborted || routerError.kind === "aborted") {
          throw routerError;
        }
        if (
          !canFallbackToNextEndpoint(routerError.kind, candidate.source) ||
          index === candidates.length - 1
        ) {
          throw routerError;
        }
        await delay(RPC_FALLBACK_BACKOFF_MS);
      }
    }

    throw new RpcRouterError({
      kind: "unknown",
      message: "No RPC endpoint could be reached.",
      chainId,
      attempts,
    });
  }

  async testConnection(
    chainId: number,
    target: ConnectionTarget = "auto",
  ): Promise<ConnectionTestResult> {
    const checkedAt = Date.now();
    const chain = resolveChainById(chainId, this.chains);
    if (!chain) {
      return {
        chainId,
        ok: false,
        error: {
          kind: "unsupported_chain",
          message: `Chain ${chainId} is not supported by this build of Balnx.`,
        },
        checkedAt,
      };
    }

    const candidates = buildEndpointCandidates(chain, this.settings, target);
    if (candidates.length === 0) {
      return {
        chainId,
        ok: false,
        error:
          target === "paid"
            ? {
                kind: "unconfigured",
                message: `No paid RPC endpoint is configured for ${chain.name}.`,
              }
            : {
                kind: "unconfigured",
                message: `No RPC endpoint is configured for ${chain.name}.`,
              },
        checkedAt,
      };
    }

    let lastFailure: ConnectionTestResult | null = null;

    for (let index = 0; index < candidates.length; index += 1) {
      if (this.signal?.aborted) {
        return {
          chainId,
          ok: false,
          error: { kind: "aborted", message: "The request was canceled." },
          checkedAt: Date.now(),
        };
      }
      const candidate = candidates[index]!;
      const probe = await probeEndpoint(chain, candidate, this.secrets);
      if (probe.ok) {
        return {
          chainId,
          ok: true,
          source: candidate.source,
          host: candidate.host,
          latencyMs: probe.latencyMs,
          checkedAt: Date.now(),
        };
      }

      lastFailure = {
        chainId,
        ok: false,
        source: candidate.source,
        host: candidate.host,
        error: { kind: probe.kind, message: probe.message },
        checkedAt: Date.now(),
      };

      const canRetryNext =
        canFallbackToNextEndpoint(probe.kind, candidate.source) &&
        index < candidates.length - 1;
      if (!canRetryNext) return lastFailure;

      await delay(RPC_FALLBACK_BACKOFF_MS);
    }

    return (
      lastFailure ?? {
        chainId,
        ok: false,
        error: { kind: "unknown", message: "No RPC endpoint could be reached." },
        checkedAt: Date.now(),
      }
    );
  }
}

export function createRpcRouter(
  settings: RpcSettings,
  options: RpcRouterOptions = {},
): RpcRouter {
  return new RpcRouterImpl(settings, options);
}
