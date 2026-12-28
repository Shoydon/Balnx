import type { ChainDefinition } from "@/types/chain";
import type { EndpointSource, RpcErrorKind } from "@/types/rpc";
import { createClientForEndpoint } from "@/lib/viem/clients";
import { classifyRpcError } from "@/lib/viem/errors";
import { hostnameOf } from "@/lib/utils/formatting";

export interface EndpointCandidate {
  url: string;
  source: EndpointSource;
  host: string;
}

export type ProbeResult =
  | { ok: true; latencyMs: number }
  | { ok: false; kind: RpcErrorKind; message: string };

/**
 * Calls eth_chainId on an endpoint and checks it serves the expected chain.
 * One of the few places a raw RPC URL is touched, so the URL is never echoed.
 */
export async function probeEndpoint(
  chain: ChainDefinition,
  candidate: EndpointCandidate,
  secrets: string[] = [],
): Promise<ProbeResult> {
  const startedAt = performance.now();
  try {
    const client = createClientForEndpoint(chain, candidate.url);
    const reportedChainId = await client.getChainId();
    if (reportedChainId !== chain.id) {
      return {
        ok: false,
        kind: "chain_mismatch",
        message: `Chain ID mismatch: ${candidate.host} reports chain ${reportedChainId}, but ${chain.name} is chain ${chain.id}.`,
      };
    }
    return { ok: true, latencyMs: Math.max(1, Math.round(performance.now() - startedAt)) };
  } catch (error) {
    const classified = classifyRpcError(error, {
      host: candidate.host,
      secrets,
    });
    return {
      ok: false,
      kind: classified.kind,
      message: classified.message,
    };
  }
}

export function makeCandidate(
  url: string,
  source: EndpointSource,
): EndpointCandidate {
  return { url, source, host: hostnameOf(url) };
}

export type RpcVerificationResult =
  | { ok: true }
  | { ok: false; message: string };

/** Checks every RPC URL reports the expected chain ID via eth_chainId. */
export async function verifyRpcEndpointChainIds(
  chain: ChainDefinition,
  urls: string[],
): Promise<RpcVerificationResult> {
  const probes = await Promise.all(
    urls.map(async (url) => {
      const candidate = makeCandidate(url, "public");
      return { probe: await probeEndpoint(chain, candidate) };
    }),
  );

  for (const { probe } of probes) {
    if (!probe.ok) return { ok: false, message: probe.message };
  }
  return { ok: true };
}
