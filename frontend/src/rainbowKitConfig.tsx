'use client';

import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { base, metaMaskWallet, rainbowWallet, safeWallet, walletConnectWallet } from "@rainbow-me/rainbowkit/wallets";
import { createConnector, injected } from "wagmi";
import { sepolia } from "wagmi/chains";

const metaMaskWithInAppProvider: typeof metaMaskWallet = (options) => {
    const wallet = metaMaskWallet(options);
    if (typeof window === "undefined" || !/MetaMaskMobile/i.test(window.navigator.userAgent) || !wallet.installed) {
        return wallet;
    }

    // MetaMask's own browser already has a provider. Requests can stay in that browser.
    return {
        ...wallet,
        mobile: undefined,
        createConnector: (details) => createConnector((config) => ({
            ...injected({ target: "metaMask" })(config),
            ...details,
        })),
    };
};

export default getDefaultConfig({
    appName: "SVG Mint",
    appDescription: "NFT minting and auctions on the Ethereum Sepolia testnet.",
    projectId: process.env.NEXT_PUBLIC_PROJECT_ID!,
    chains: [sepolia],
    wallets: [{ groupName: "Popular", wallets: [safeWallet, rainbowWallet, base, metaMaskWithInAppProvider, walletConnectWallet] }],
    ssr: false,
});
