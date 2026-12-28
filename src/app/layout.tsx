import type { Metadata, Viewport } from "next";

import { Providers } from "@/app/providers";
import "./globals.css";

const THEME_INIT_SCRIPT = `(function(){try{var raw=localStorage.getItem("balnx.v1.theme");if(raw){var theme=JSON.parse(raw);if(theme==="light"){document.documentElement.classList.remove("dark");document.documentElement.style.colorScheme="light";}}}catch(e){}})();`;

export const metadata: Metadata = {
  title: "balnx — Every chain. One view.",
  description:
    "Balnx is a read-only multichain portfolio tracker. Paste an EVM wallet address and view native and ERC-20 token balances across Ethereum, Base, Arbitrum, Optimism, Polygon, Avalanche and their testnets. No login, no wallet connection.",
  applicationName: "balnx",
  keywords: [
    "multichain portfolio",
    "evm wallet tracker",
    "erc20 balances",
    "ethereum",
    "base",
    "arbitrum",
    "optimism",
    "polygon",
    "avalanche",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#070a11" },
    { media: "(prefers-color-scheme: light)", color: "#f5f7fb" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
