import type { Address } from "viem";

import type { CuratedToken } from "@/types/token";

/**
 * Curated ERC-20 lists per chain.
 *
 * Standard EVM RPC endpoints cannot enumerate every token an address owns.
 * Balnx therefore only checks these curated contracts plus any tokens the user
 * imports manually. Metadata (name, symbol, decimals) is still read on-chain and
 * overrides the fallback values below.
 *
 * All addresses and metadata were verified against live public RPC endpoints.
 */
export const CURATED_TOKENS: CuratedToken[] = [
  // Ethereum mainnet
  { chainId: 1, address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", name: "USD Coin", symbol: "USDC", decimals: 6 },
  { chainId: 1, address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", name: "Tether USD", symbol: "USDT", decimals: 6 },
  { chainId: 1, address: "0x6B175474E89094C44Da98b954EedeAC495271d0F", name: "Dai Stablecoin", symbol: "DAI", decimals: 18 },
  { chainId: 1, address: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", name: "Wrapped Ether", symbol: "WETH", decimals: 18 },
  { chainId: 1, address: "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599", name: "Wrapped BTC", symbol: "WBTC", decimals: 8 },
  { chainId: 1, address: "0x514910771AF9Ca656af840dff83E8264EcF986CA", name: "ChainLink Token", symbol: "LINK", decimals: 18 },
  { chainId: 1, address: "0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984", name: "Uniswap", symbol: "UNI", decimals: 18 },
  { chainId: 1, address: "0x7Fc66500c84A76Ad7e9c93437bFc5Ac33E2DDaE9", name: "Aave Token", symbol: "AAVE", decimals: 18 },

  // Base mainnet
  { chainId: 8453, address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", name: "USD Coin", symbol: "USDC", decimals: 6 },
  { chainId: 8453, address: "0x4200000000000000000000000000000000000006", name: "Wrapped Ether", symbol: "WETH", decimals: 18 },
  { chainId: 8453, address: "0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf", name: "Coinbase Wrapped BTC", symbol: "cbBTC", decimals: 8 },
  { chainId: 8453, address: "0x940181a94A35A4569E4529A3CDfB74e38FD98631", name: "Aerodrome", symbol: "AERO", decimals: 18 },
  { chainId: 8453, address: "0x4ed4E862860beD51a9570b96d89aF5E1B0Efefed", name: "Degen", symbol: "DEGEN", decimals: 18 },

  // Arbitrum One
  { chainId: 42161, address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", name: "USD Coin", symbol: "USDC", decimals: 6 },
  { chainId: 42161, address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", name: "USDT0", symbol: "USDT0", decimals: 6 },
  { chainId: 42161, address: "0xDA10009cBd5D07dd0CeCc66161FC93D7c9000da1", name: "Dai Stablecoin", symbol: "DAI", decimals: 18 },
  { chainId: 42161, address: "0x82aF49447D8a07e3bd95BD0d56f35241523fBab1", name: "Wrapped Ether", symbol: "WETH", decimals: 18 },
  { chainId: 42161, address: "0x2f2a2543B76A4166549F7aaB2e75Bef0aefC5B0f", name: "Wrapped BTC", symbol: "WBTC", decimals: 8 },
  { chainId: 42161, address: "0x912CE59144191C1204E64559FE8253a0e49E6548", name: "Arbitrum", symbol: "ARB", decimals: 18 },
  { chainId: 42161, address: "0xfc5A1A6EB076a2C7aD06eD22C90d7E710E35ad0a", name: "GMX", symbol: "GMX", decimals: 18 },
  { chainId: 42161, address: "0xf97f4df75117a78c1A5a0DBb814Af92458539FB4", name: "ChainLink Token", symbol: "LINK", decimals: 18 },

  // Optimism
  { chainId: 10, address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", name: "USD Coin", symbol: "USDC", decimals: 6 },
  { chainId: 10, address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", name: "Tether USD", symbol: "USDT", decimals: 6 },
  { chainId: 10, address: "0xDA10009cBd5D07dd0CeCc66161FC93D7c9000da1", name: "Dai Stablecoin", symbol: "DAI", decimals: 18 },
  { chainId: 10, address: "0x4200000000000000000000000000000000000006", name: "Wrapped Ether", symbol: "WETH", decimals: 18 },
  { chainId: 10, address: "0x4200000000000000000000000000000000000042", name: "Optimism", symbol: "OP", decimals: 18 },
  { chainId: 10, address: "0x68f180fcCe6836688e9084f035309E29Bf0A2095", name: "Wrapped BTC", symbol: "WBTC", decimals: 8 },
  { chainId: 10, address: "0x350a791Bfc2C21F9Ed5d10980Dad2e2638ffa7f6", name: "ChainLink Token", symbol: "LINK", decimals: 18 },

  // Polygon
  { chainId: 137, address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", name: "USD Coin", symbol: "USDC", decimals: 6 },
  { chainId: 137, address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", name: "USDT0", symbol: "USDT0", decimals: 6 },
  { chainId: 137, address: "0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063", name: "Dai Stablecoin", symbol: "DAI", decimals: 18 },
  { chainId: 137, address: "0x7ceB23fD6bC0adD59E62ac25578270cFf1b9f619", name: "Wrapped Ether", symbol: "WETH", decimals: 18 },
  { chainId: 137, address: "0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270", name: "Wrapped POL", symbol: "WPOL", decimals: 18 },
  { chainId: 137, address: "0x53E0bca35eC356BD5ddDFebbD1Fc0fD03FaBad39", name: "ChainLink Token", symbol: "LINK", decimals: 18 },

  // Avalanche C-Chain
  { chainId: 43114, address: "0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E", name: "USD Coin", symbol: "USDC", decimals: 6 },
  { chainId: 43114, address: "0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7", name: "TetherToken", symbol: "USDt", decimals: 6 },
  { chainId: 43114, address: "0xd586E7F844cEa2F87f50152665BCbc2C279D8d70", name: "Dai Stablecoin", symbol: "DAI.e", decimals: 18 },
  { chainId: 43114, address: "0x49D5c2BdFfac6CE2BFdB6640F4F80f226bc10bAB", name: "Wrapped Ether", symbol: "WETH.e", decimals: 18 },
  { chainId: 43114, address: "0x50b7545627a5162F82A992c33b87aDc75187B218", name: "Wrapped BTC", symbol: "WBTC.e", decimals: 8 },
  { chainId: 43114, address: "0x6e84a6216eA6dACC71eE8E6b0a5B7322EEbC0fDd", name: "JoeToken", symbol: "JOE", decimals: 18 },

  // Testnets
  { chainId: 11155111, address: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238", name: "USDC", symbol: "USDC", decimals: 6 },
  { chainId: 11155111, address: "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14", name: "Wrapped Ether", symbol: "WETH", decimals: 18 },
  { chainId: 11155111, address: "0x779877A7B0D9E8603169DdbD7836e478b4624789", name: "ChainLink Token", symbol: "LINK", decimals: 18 },

  { chainId: 84532, address: "0x036CbD53842c5426634e7929541eC2318f3dCF7e", name: "USDC", symbol: "USDC", decimals: 6 },

  { chainId: 421614, address: "0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d", name: "USD Coin", symbol: "USDC", decimals: 6 },

  { chainId: 11155420, address: "0x5fd84259d66Cd46123540766Be93DFE6D43130D7", name: "USDC", symbol: "USDC", decimals: 6 },

  { chainId: 80002, address: "0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582", name: "USDC", symbol: "USDC", decimals: 6 },

  { chainId: 43113, address: "0x5425890298aed601595a70AB815c96711a31Bc65", name: "USDC", symbol: "USDC", decimals: 6 },
];

const TOKENS_BY_CHAIN = new Map<number, CuratedToken[]>();
for (const token of CURATED_TOKENS) {
  const list = TOKENS_BY_CHAIN.get(token.chainId) ?? [];
  list.push(token);
  TOKENS_BY_CHAIN.set(token.chainId, list);
}

export function getCuratedTokens(chainId: number): CuratedToken[] {
  return TOKENS_BY_CHAIN.get(chainId) ?? [];
}

export function isCuratedToken(chainId: number, address: Address): boolean {
  const normalized = address.toLowerCase();
  return getCuratedTokens(chainId).some(
    (token) => token.address.toLowerCase() === normalized,
  );
}
