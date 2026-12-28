import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

import { CHAINS, customChainToDefinition, getChainById } from "@/config/chains";
import { fetchChainPortfolio } from "@/lib/portfolio/fetch-chain";
import { createRpcRouter } from "@/lib/viem/rpc-router";
import {
  canFallbackToNextEndpoint,
  classifyRpcError,
} from "@/lib/viem/errors";
import { validateAddress } from "@/lib/validation/address";
import {
  parseCustomChainForm,
  sanitizeCustomChains,
} from "@/lib/validation/custom-chain";
import { formatTokenAmount } from "@/lib/utils/formatting";
import type { CustomChainRecord } from "@/types/chain";
import type { RpcSettings } from "@/types/rpc";

const results: Array<{ name: string; ok: boolean; detail: string }> = [];

function check(name: string, ok: boolean, detail: string) {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${name} — ${detail}`);
}

function errorInfo(error: unknown): { kind?: string; message?: string } {
  if (error && typeof error === "object") {
    const record = error as { kind?: unknown; message?: unknown };
    return {
      kind: typeof record.kind === "string" ? record.kind : undefined,
      message: typeof record.message === "string" ? record.message : undefined,
    };
  }
  return { message: String(error) };
}

const freeSettings: RpcSettings = {
  strategy: "free-first",
  provider: "alchemy",
  apiKey: "",
  perChainUrls: {},
};

async function main() {
  check(
    "valid lowercase address",
    validateAddress("0xd8da6bf26964af9d7eed9e03e53415d37aa96045").status === "valid",
    "accepted",
  );
  check(
    "invalid address rejected",
    validateAddress("0x1234").status === "invalid",
    "short input rejected",
  );
  check(
    "bad mixed-case checksum rejected",
    validateAddress("0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96046").status === "invalid",
    "checksum mismatch rejected",
  );
  check("empty input", validateAddress("   ").status === "empty", "empty state");

  const customForm = parseCustomChainForm(
    {
      name: "Example Network",
      chainId: "999999",
      rpcUrls: "https://rpc.example.com",
      blockExplorerUrl: "https://explorer.example.com/",
      nativeName: "Example",
      nativeSymbol: "EX",
      nativeDecimals: "18",
    },
    { existingCustomIds: [], editingId: null },
  );
  check("custom network form validation", customForm.ok, customForm.ok ? "valid" : "rejected");
  if (customForm.ok) {
    const customChain = customChainToDefinition(customForm.value);
    check(
      "custom chain definition",
      customChain.kind === "custom" &&
        customChain.family === undefined &&
        customChain.blockExplorerUrl === "https://explorer.example.com",
      `${customChain.key} ${customChain.kind}`,
    );
  }
  const customCollision = parseCustomChainForm(
    {
      name: "Collision",
      chainId: "1",
      rpcUrls: "https://rpc.example.com",
      blockExplorerUrl: "https://explorer.example.com",
      nativeName: "Ether",
      nativeSymbol: "ETH",
      nativeDecimals: "18",
    },
    { existingCustomIds: [], editingId: null },
  );
  check(
    "custom network rejects built-in chain ID",
    !customCollision.ok && Boolean(customCollision.errors.chainId),
    !customCollision.ok ? (customCollision.errors.chainId ?? "") : "accepted",
  );
  const sanitizedCustom = sanitizeCustomChains([
    { id: 1, name: "Built-in", rpcUrls: ["https://rpc.example.com"], blockExplorerUrl: "https://explorer.example.com", nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 } },
    { id: 999999, name: "Example Network", rpcUrls: ["https://rpc.example.com"], blockExplorerUrl: "https://explorer.example.com/", nativeCurrency: { name: "Example", symbol: "EX", decimals: 18 } },
  ]);
  check(
    "custom chain storage sanitization",
    sanitizedCustom.length === 1 &&
      sanitizedCustom[0]?.id === 999999 &&
      sanitizedCustom[0]?.blockExplorerUrl === "https://explorer.example.com",
    `${sanitizedCustom.length} stored`,
  );
  const customRecord: CustomChainRecord = {
    id: 999999,
    name: "Example Network",
    rpcUrls: ["https://rpc.example.com"],
    blockExplorerUrl: "https://explorer.example.com",
    nativeCurrency: { name: "Example", symbol: "EX", decimals: 18 },
  };
  const customRouter = createRpcRouter(freeSettings, {
    chains: [customChainToDefinition(customRecord)],
  });
  const customTest = await customRouter.testConnection(999999, "paid");
  check(
    "custom chain resolved by router",
    !customTest.ok && customTest.error?.kind === "unconfigured",
    customTest.error?.message ?? "",
  );

  const router = createRpcRouter(freeSettings);
  for (const chain of CHAINS) {
    const result = await router.testConnection(chain.id, "auto");
    check(
      `public connection ${chain.name}`,
      result.ok,
      result.ok
        ? `${result.source} ${result.host} ${result.latencyMs}ms`
        : `${result.error?.kind}: ${result.error?.message}`,
    );
  }

  const whale = "0x28C6c06298d514Db089934071355E5743bf21d60" as const;
  const mainnets = CHAINS.filter((chain) => chain.kind === "mainnet");
  const started = Date.now();
  const settled = await Promise.allSettled(
    mainnets.map((chain) =>
      fetchChainPortfolio({
        chain,
        address: whale,
        settings: freeSettings,
        manualTokens: [],
      }),
    ),
  );
  const elapsed = Date.now() - started;
  const okCount = settled.filter((item) => item.status === "fulfilled").length;
  check(
    "6 mainnets concurrent fetch",
    okCount === mainnets.length,
    `${okCount}/${mainnets.length} ok in ${elapsed}ms`,
  );

  settled.forEach((item, index) => {
    const chain = mainnets[index];
    if (!chain) return;
    if (item.status === "fulfilled") {
      const result = item.value;
      const nonzero = result.tokens.filter((token) => token.balance > 0n);
      console.log(
        `  ${chain.shortName}: native ${result.native.formattedBalance} ${result.native.symbol} | tokens ${nonzero.length}/${result.tokens.length} nonzero | source ${result.endpointSource} ${result.endpointHost} | attempts ${result.attempts.length} | tokenErrors ${result.tokenErrors.length}`,
      );
      if (nonzero.length > 0) {
        console.log(
          `    nonzero: ${nonzero
            .slice(0, 5)
            .map((token) => `${token.symbol}=${token.formattedBalance}`)
            .join(", ")}`,
        );
      }
      for (const tokenError of result.tokenErrors) {
        console.log(`    tokenError: ${tokenError.kind} ${tokenError.message}`);
      }
    } else {
      console.log(`  ${chain.shortName}: FAILED`, errorInfo(item.reason));
    }
  });

  const ethOutcome = settled[0];
  if (ethOutcome?.status === "fulfilled") {
    const ethResult = ethOutcome.value;
    const nonzero = ethResult.tokens.filter((token) => token.balance > 0n);
    check("ethereum ERC-20 discovery", nonzero.length > 0, `${nonzero.length} nonzero tokens`);
    check(
      "ethereum token decimals respected",
      ethResult.tokens.every((token) => token.decimals >= 0 && token.decimals <= 255),
      ethResult.tokens.map((token) => `${token.symbol}:${token.decimals}`).join(","),
    );
  }

  for (const chain of CHAINS.filter((item) => item.kind === "testnet")) {
    try {
      const result = await fetchChainPortfolio({
        chain,
        address: whale,
        settings: freeSettings,
        manualTokens: [],
      });
      check(
        `testnet fetch ${chain.name}`,
        true,
        `native ${result.native.formattedBalance} ${result.native.symbol}; tokens ${result.tokens.length}; errors ${result.tokenErrors.length}`,
      );
    } catch (error) {
      check(`testnet fetch ${chain.name}`, false, errorInfo(error).message ?? "unknown");
    }
  }

  const ethereum = getChainById(1);
  if (ethereum) {
    const shib = "0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE" as const;
    const withManual = await fetchChainPortfolio({
      chain: ethereum,
      address: whale,
      settings: freeSettings,
      manualTokens: [shib],
    });
    const shibHolding = withManual.tokens.find(
      (token) => token.address.toLowerCase() === shib.toLowerCase(),
    );
    check(
      "manual ERC-20 import",
      Boolean(shibHolding) && shibHolding?.source === "manual",
      shibHolding
        ? `${shibHolding.name} (${shibHolding.symbol}) ${shibHolding.formattedBalance}`
        : "not found",
    );

    const nonToken = "0x0000000000000000000000000000000000000001" as const;
    const withBad = await fetchChainPortfolio({
      chain: ethereum,
      address: whale,
      settings: freeSettings,
      manualTokens: [nonToken],
    });
    check(
      "invalid token contract handled gracefully",
      withBad.tokenErrors.length > 0 && Boolean(withBad.native),
      withBad.tokenErrors
        .map((item) => `${item.kind}: ${item.message.slice(0, 70)}`)
        .join(" | "),
    );
  }

  const paidOnlyEmpty: RpcSettings = {
    strategy: "paid-only",
    provider: "alchemy",
    apiKey: "",
    perChainUrls: {},
  };
  const emptyRouter = createRpcRouter(paidOnlyEmpty);
  try {
    await emptyRouter.executeWithFallback(1, async () => null);
    check("paid only unconfigured reported", false, "did not throw");
  } catch (error) {
    const info = errorInfo(error);
    check(
      "paid only unconfigured reported",
      info.kind === "unconfigured",
      `${info.kind}: ${info.message}`,
    );
  }
  const unconfiguredTest = await emptyRouter.testConnection(1, "paid");
  check(
    "paid only test connection reports unconfigured",
    !unconfiguredTest.ok && unconfiguredTest.error?.kind === "unconfigured",
    unconfiguredTest.error?.message ?? "",
  );

  const base = getChainById(8453);
  if (base) {
    const paidBase: RpcSettings = {
      strategy: "paid-only",
      provider: "custom",
      apiKey: "",
      perChainUrls: { 8453: "https://base-rpc.publicnode.com" },
    };
    try {
      const result = await fetchChainPortfolio({
        chain: base,
        address: whale,
        settings: paidBase,
        manualTokens: [],
      });
      check(
        "paid only per-chain URL works",
        result.endpointSource === "per-chain" && result.attempts.length === 1,
        `${result.endpointSource} ${result.endpointHost} attempts ${result.attempts.length}`,
      );
    } catch (error) {
      check("paid only per-chain URL works", false, errorInfo(error).message ?? "unknown");
    }
  }

  if (ethereum) {
    const wrongChain: RpcSettings = {
      strategy: "paid-only",
      provider: "custom",
      apiKey: "",
      perChainUrls: { 1: "https://optimism-rpc.publicnode.com" },
    };
    try {
      await fetchChainPortfolio({
        chain: ethereum,
        address: whale,
        settings: wrongChain,
        manualTokens: [],
      });
      check("chain mismatch detected", false, "did not throw");
    } catch (error) {
      const info = errorInfo(error);
      check("chain mismatch detected", info.kind === "chain_mismatch", `${info.kind}: ${info.message}`);
    }

    const badKey = "test-invalid-key-1234567890";
    const badAlchemy: RpcSettings = {
      strategy: "paid-only",
      provider: "alchemy",
      apiKey: badKey,
      perChainUrls: {},
    };
    try {
      await fetchChainPortfolio({
        chain: ethereum,
        address: whale,
        settings: badAlchemy,
        manualTokens: [],
      });
      check("invalid API key rejected", false, "did not throw");
    } catch (error) {
      const info = errorInfo(error);
      console.log(`  invalid key classification: kind=${info.kind} message=${info.message}`);
      const leaked = (info.message ?? "").includes(badKey);
      check(
        "invalid API key rejected without leaking key",
        !leaked && info.kind !== undefined,
        `kind=${info.kind}`,
      );
    }
  }

  const mocked429 = Object.assign(new Error("HTTP request failed. Status: 429"), {
    name: "HttpRequestError",
    status: 429,
  });
  const classified429 = classifyRpcError(mocked429);
  check(
    "classify HTTP 429 -> rate_limit, fallback allowed",
    classified429.kind === "rate_limit" &&
      canFallbackToNextEndpoint(classified429.kind, "public") &&
      canFallbackToNextEndpoint(classified429.kind, "paid-provider"),
    classified429.kind,
  );

  const mocked401 = Object.assign(new Error("HTTP request failed. Status: 401"), {
    name: "HttpRequestError",
    status: 401,
  });
  const classified401 = classifyRpcError(mocked401);
  check(
    "classify HTTP 401 -> unauthorized, no paid fallback",
    classified401.kind === "unauthorized" &&
      canFallbackToNextEndpoint(classified401.kind, "public") &&
      !canFallbackToNextEndpoint(classified401.kind, "paid-provider"),
    classified401.kind,
  );

  const mockedTimeout = Object.assign(new Error("timed out"), {
    name: "TimeoutError",
  });
  check(
    "classify timeout",
    classifyRpcError(mockedTimeout).kind === "timeout",
    classifyRpcError(mockedTimeout).kind,
  );

  const mockedRevert = Object.assign(new Error("execution reverted"), {
    name: "ContractFunctionExecutionError",
    cause: Object.assign(new Error("execution reverted"), {
      name: "ContractFunctionRevertedError",
    }),
  });
  const classifiedRevert = classifyRpcError(mockedRevert);
  check(
    "classify contract revert -> no fallback",
    classifiedRevert.kind === "contract_error" &&
      !canFallbackToNextEndpoint(classifiedRevert.kind, "public"),
    classifiedRevert.kind,
  );

  check(
    "format tiny amount",
    formatTokenAmount(1n, 18) === "< 0.000001",
    formatTokenAmount(1n, 18),
  );
  check("format zero", formatTokenAmount(0n, 18) === "0", "0");
  check(
    "format 1.5 USDC",
    formatTokenAmount(1_500_000n, 6) === "1.5",
    formatTokenAmount(1_500_000n, 6),
  );

  if (ethereum) {
    const upstream = "https://ethereum-rpc.publicnode.com";
    const server = createServer((request, response) => {
      const chunks: Buffer[] = [];
      request.on("data", (chunk: Buffer) => chunks.push(chunk));
      request.on("end", () => {
        if (request.url === "/bad") {
          response.writeHead(503, { "content-type": "text/plain" });
          response.end("service unavailable");
          return;
        }
        void fetch(upstream, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: Buffer.concat(chunks),
        })
          .then(async (upstreamResponse) => {
            response.writeHead(upstreamResponse.status, {
              "content-type": "application/json",
            });
            response.end(await upstreamResponse.text());
          })
          .catch(() => {
            response.writeHead(500);
            response.end();
          });
      });
    });

    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = (server.address() as AddressInfo).port;
    const baseUrl = `http://127.0.0.1:${port}`;
    const originalRpcUrls = [...ethereum.rpcUrls];

    try {
      ethereum.rpcUrls = [`${baseUrl}/bad`];
      const fallbackSettings: RpcSettings = {
        strategy: "free-first",
        provider: "custom",
        apiKey: "",
        perChainUrls: { 1: `${baseUrl}/good` },
      };
      try {
        const result = await fetchChainPortfolio({
          chain: ethereum,
          address: whale,
          settings: fallbackSettings,
          manualTokens: [],
        });
        check(
          "free-first falls back from failing public to paid",
          result.endpointSource === "per-chain" &&
            result.attempts.length === 2 &&
            result.attempts[0]?.source === "public" &&
            result.attempts[1]?.source === "per-chain" &&
            result.fallbackUsed,
          `source=${result.endpointSource} attempts=${result.attempts
            .map((attempt) => attempt.source)
            .join("→")} native=${result.native.formattedBalance}`,
        );
      } catch (error) {
        check("free-first falls back from failing public to paid", false, errorInfo(error).message ?? "unknown");
      }

      const paidOnlyRouter = createRpcRouter({
        strategy: "paid-only",
        provider: "custom",
        apiKey: "",
        perChainUrls: { 1: `${baseUrl}/good` },
      });
      const paidOnlyTest = await paidOnlyRouter.testConnection(1, "auto");
      check(
        "paid-only never probes public endpoints",
        paidOnlyTest.ok &&
          paidOnlyTest.source === "per-chain" &&
          paidOnlyTest.host === `127.0.0.1:${port}`,
        `${paidOnlyTest.source} ${paidOnlyTest.host}`,
      );

      ethereum.rpcUrls = originalRpcUrls;
      const workingPublicSettings: RpcSettings = {
        strategy: "free-first",
        provider: "custom",
        apiKey: "",
        perChainUrls: { 1: `${baseUrl}/bad` },
      };
      try {
        const result = await fetchChainPortfolio({
          chain: ethereum,
          address: whale,
          settings: workingPublicSettings,
          manualTokens: [],
        });
        check(
          "free-first does not call paid when public succeeds",
          result.endpointSource === "public" && result.attempts.length === 1,
          `source=${result.endpointSource} attempts=${result.attempts.length}`,
        );
      } catch (error) {
        check("free-first does not call paid when public succeeds", false, errorInfo(error).message ?? "unknown");
      }
    } finally {
      ethereum.rpcUrls = originalRpcUrls;
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  }

  const failed = results.filter((item) => !item.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length > 0) {
    console.log("FAILED CHECKS:", failed.map((item) => item.name));
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("Fatal", error);
  process.exit(1);
});
