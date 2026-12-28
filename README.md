# balnx

**Every chain. One view.**

Balnx is a client-side, read-only multichain portfolio tracker for EVM wallets. Paste an address, select any mix of mainnets and testnets, and view native and ERC-20 balances in one dashboard — with no login, no account, and no wallet connection.

![Blnx dashboard showing native and ERC-20 balances across six testnets](./docs/screenshots/dashboard.png)

## Features

- **Multi-chain selector** — 6 mainnets, 6 testnets, and user-defined custom EVM networks: search, bulk select mainnets/testnets/custom, clear all, per-network icons and badges, selection and custom networks persisted in `localStorage`.
- **Custom networks** — add, edit, and remove EVM-compatible networks with name, chain ID, RPC URL(s), block explorer URL, and native currency. Inputs are validated and every RPC is checked with `eth_chainId` before saving. Custom networks appear everywhere built-in chains do.
- **Wallet address input** — Viem validation (format + EIP-55 checksum), paste and clear buttons, inline errors, no wallet permissions requested.
- **Concurrent fetching** — each selected network loads independently through TanStack Query; one failing network never blocks the others. Controlled concurrency, 12s request timeouts, endpoint fallback with backoff, manual refresh, optional auto-refresh (15s / 30s / 60s), and request cancellation.
- **Portfolio dashboard** — wallet overview with selected/fetched/failed network counts, token count and last refresh time; expandable network cards; consolidated holdings table with search, network filter, balance sorting, grouping by network, copy contract address, block explorer links, and a show-zero-balances toggle.
- **ERC-20 support** — curated verified token lists per chain plus manual token contract imports. Metadata (`name`, `symbol`, `decimals`) and balances are read on-chain via Multicall3 with per-token graceful failure and individual-call fallback. Identical symbols on different chains stay separate holdings.
- **RPC configuration** — public RPCs by default, plus optional Alchemy, Infura, QuickNode, Ankr, and custom per-chain URLs. Two routing strategies: **Free First** (default) and **Paid Only**. Connection testing with chain-ID verification and classified error reporting.
- **Dark-first UI** — responsive layout for desktop, tablet, and mobile, with a light theme toggle.
- **No backend** — everything runs in the browser against public or user-configured RPC endpoints.

## Supported networks

| Mainnet | Chain ID | Testnet | Chain ID |
| --- | ---: | --- | ---: |
| Ethereum | 1 | Ethereum Sepolia | 11155111 |
| Base | 8453 | Base Sepolia | 84532 |
| Arbitrum One | 42161 | Arbitrum Sepolia | 421614 |
| Optimism | 10 | OP Sepolia | 11155420 |
| Polygon | 137 | Polygon Amoy | 80002 |
| Avalanche C-Chain | 43114 | Avalanche Fuji | 43113 |

The registry lives in `src/config/chains.ts`. Each entry carries chain ID, name, native currency, decimals, block explorer, verified public RPC URLs, logo URL, network family, and mainnet/testnet classification. Adding another EVM chain is a matter of adding an entry and optionally RPC provider mappings in `src/config/providers.ts`.

Custom networks are defined from the network selector (Custom → Add). They are validated client-side, verified against `eth_chainId` before saving, and stored as browser-local definitions; the built-in registry is unchanged. Custom chains have their own `Custom` badge and a deterministic monogram icon instead of a family logo.

All public RPC endpoints, Multicall3 deployments, and curated token metadata were verified against live networks.

Chain logos are referenced directly from raw GitHub URLs in `src/config/logo-sources.ts`: Ethereum, Arbitrum, Optimism, Polygon, and Avalanche marks come from the Trust Wallet assets repository; Base uses the official blue-square mark from Base's brand kit. Testnets reuse their family logo with a small amber testnet indicator. If a logo is missing or fails to load, the UI falls back to a built-in geometric glyph.

Token logos follow Trust Wallet's deterministic asset path (`blockchains/<chain>/assets/<contract>/logo.png`) for mainnet tokens, derived from the chain and contract address with no API key. Native gas assets use their own asset logo (ETH → Ethereum, POL → Polygon, AVAX → Avalanche) regardless of which chain they are held on. Tokens not listed there (and testnet tokens) show a symbol monogram fallback; nothing breaks when a logo is missing.

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript strict mode
- Viem for all blockchain interaction
- TanStack Query v5 for fetching, caching, and polling
- Tailwind CSS v4, shadcn/ui-style components on Radix primitives, Lucide icons

## Getting started

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm typecheck    # tsc --noEmit
pnpm lint
pnpm build
pnpm start
```

## RPC architecture

Routing decisions live in `src/lib/viem/rpc-router.ts`; UI components never construct RPC URLs directly.

- **Free First (default):** tries each public endpoint for the chain, then the configured paid endpoint (provider API key or per-chain URL) only when the failure is infrastructure-related: network error, timeout, rate limit, HTTP error, invalid response, or chain-ID mismatch. Contract reverts, invalid addresses/params, and unauthorized paid keys do not trigger blind retries.
- **Paid Only:** uses only the configured paid endpoint for each chain. Chains without one are reported as **Not configured** without network requests.
- **Connection testing:** probes `eth_chainId`, checks it matches the expected chain, and reports latency or a classified error (network, timeout, rate limit, HTTP, unauthorized, invalid response, unsupported method, chain mismatch, invalid address/params, contract failure, unconfigured).
- **Per-chain URLs** always take precedence over a provider-generated URL. QuickNode endpoints are chain-specific, so QuickNode uses per-chain URLs; custom URLs work the same way. Custom networks route through the same router: their configured RPC URLs are tried in Free First mode, and a per-chain URL overrides them. Provider API keys only build URLs for mapped built-in chains, so custom networks need a per-chain URL in Paid Only mode.

Provider URL patterns:

| Provider | URL pattern | Notes |
| --- | --- | --- |
| Alchemy | `https://<network>.g.alchemy.com/v2/<key>` | All 12 chains |
| Infura | `https://<network>.infura.io/v3/<key>` | All 12 chains |
| Ankr | `https://rpc.ankr.com/<network>/<key>` | Amoy not supported |
| QuickNode | per-chain endpoint URL | Endpoints are chain-specific |
| Custom | per-chain URL | `https://` required for remote hosts |

## API key handling and privacy

- API keys exist **only in in-memory React state**.
- They are never written to `localStorage`, `sessionStorage`, cookies, logs, or error messages.
- They are cleared on page refresh and when **Reset configuration** is used.
- API key fields use password inputs with show/hide controls.
- Request URLs/paths are redacted from all displayed errors; only hostnames are shown for endpoints.
- `localStorage` stores only the selected chain IDs, theme preference, imported token contract addresses, and custom network definitions (name, chain ID, RPC URLs, explorer URL, native currency). Provider API keys and RPC settings overrides are not persisted. Wallet addresses are not persisted.
- There is no backend proxy and no analytics.

> Your API key is stored temporarily in browser memory and cleared when you refresh the page. Requests are sent directly to your selected RPC provider. Client-side API keys may be visible in browser network requests.

Wallet addresses are public blockchain information. Balnx never requests private keys, seed phrases, or signatures, and cannot sign or broadcast transactions. RPC providers may observe the addresses you query and your network activity.

## Token discovery limitation

Standard EVM RPC endpoints cannot enumerate every ERC-20 token an address owns. Balnx checks the curated list for each network plus any contracts you import manually. It never claims complete token discovery. Zero balances are hidden by default; enable **Show zero balances** to see every checked contract.

## Architecture

```
src/
  app/                 layout, client-only page shell, theme CSS, favicon
  components/
    layout/            header, logo, theme toggle
    dashboard/         wallet input, overview, refresh controls, network cards,
                       holdings table, manual token import, status panels
    chains/            chain selector, selector item, custom network sheet,
                       chain icon, kind badge
    rpc/               settings sheet, strategy/provider selectors, per-chain form,
                       connection status
    ui/                button, badge, card, input, label, select, sheet, popover,
                       switch, skeleton, copy button, textarea
  config/              chains, providers, curated tokens
  hooks/               wallet address, selected chains, custom chains, rpc config,
                       portfolio, manual tokens, clipboard
  lib/
    viem/              clients, balance, erc20, rpc-router, rpc-health, errors
    portfolio/         per-chain fetch orchestration, holdings flattening
    validation/        address, RPC/explorer URL and custom network validation
    utils/             formatting, storage, concurrency, cn
  types/               chain, rpc, token, portfolio
```

## Verification

`scripts/smoke-test.ts` exercises the service layer against live RPCs without starting the app:

```bash
pnpm dlx tsx scripts/smoke-test.ts
```

It verifies address validation, all 12 public endpoints and chain IDs, concurrent mainnet fetching, ERC-20 discovery/decimals, manual token imports, graceful invalid-contract handling, Paid Only unconfigured reporting, per-chain URL routing, chain-ID mismatch detection, invalid API key classification without key leakage, Free First fallback from a failing public endpoint to a paid endpoint, Paid Only never probing public endpoints, error classification, and amount formatting.

## Notes

- USD valuations are intentionally omitted — no reliable pricing source is configured, and testnet assets are never assigned fiat values.
- This is a read-only tracker: there is no signing, transaction building, or broadcasting.
