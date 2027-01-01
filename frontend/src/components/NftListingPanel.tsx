"use client";

import Link from "next/link";
import { useState } from "react";
import { BaseError, zeroAddress } from "viem";
import { useAccount, useChainId, useReadContract } from "wagmi";
import { marketplaceAbi } from "@/constants/abis/marketplaceAbi";
import { chainToContract } from "@/constants/contractAddresses";
import { useListNft, useNftApproval } from "@/utils/hooks";
import { parseListingPrice } from "@/utils/listingPrice";
import { ConnectWalletButton } from "./ConnectWalletButton";
import { NftListingForm } from "./NftListingForm";
import styles from "./NftListingForm.module.css";

type Props = { nftContract: `0x${string}`; tokenId: bigint };

function errorMessage(error: unknown): string | undefined {
    if (!error) return undefined;
    if (error instanceof BaseError) return error.shortMessage;
    return error instanceof Error ? error.message : "The request failed. Please try again.";
}

export function NftListingPanel(props: Props) {
    const { address, isConnected, chainId: walletChainId } = useAccount();
    const chainId = useChainId();

    if (!isConnected || walletChainId !== 11155111 || !chainToContract[chainId]) {
        return (
            <section className={styles.panel}>
                <h2 className={styles.title}>List your NFT</h2>
                <p>{isConnected ? "Switch your wallet to Sepolia to list this NFT." : "Connect your wallet on Sepolia to list this NFT."}</p>
                <ConnectWalletButton />
            </section>
        );
    }

    // Reset transaction and input state when the wallet, chain, or selected NFT changes.
    return <ConnectedListing key={`${chainId}:${address}:${props.nftContract}:${props.tokenId}`} {...props} />;
}

function ConnectedListing({ nftContract, tokenId }: Props) {
    const [startingPrice, setStartingPrice] = useState("");
    const price = parseListingPrice(startingPrice);
    const approval = useNftApproval(nftContract, tokenId);
    const listing = useListNft(price.amount ?? 0n, nftContract, tokenId);
    const chainId = useChainId();
    const auction = useReadContract({
        address: chainToContract[chainId].marketplace,
        abi: marketplaceAbi,
        functionName: "getIdToAuction",
        args: [nftContract, tokenId],
        query: { refetchInterval: 10_000 },
    });
    const isListed = listing.receipt?.status === "success";
    const hasAuction = auction.data && auction.data.seller !== zeroAddress;
    const isChecking = approval.isChecking || auction.isLoading;
    const isCheckingError = approval.isCheckingError || auction.isError;
    const busy = approval.isApprovalPending || approval.isApprovalConfirming ||
        listing.isListingPending || listing.isListingConfirming;
    const ready = approval.isOwner && !isChecking && !isCheckingError && !busy && !hasAuction && !isListed;

    if (hasAuction && !isListed) {
        return (
            <section className={styles.panel}>
                <h2 className={styles.title}>{auction.data.auctionState === 2 ? "Auction completed" : "NFT already listed"}</h2>
                <p>{auction.data.auctionState === 2
                    ? "This NFT already has a completed auction on this marketplace."
                    : "This NFT already has an auction. You can view it in the marketplace."}</p>
                <Link className={styles.link} href={`/marketplace/${nftContract}/${tokenId}`}>View auction</Link>
            </section>
        );
    }

    return (
        <>
            <NftListingForm
                nftContract={nftContract}
                tokenId={tokenId.toString()}
                startingPrice={startingPrice}
                onPriceChange={setStartingPrice}
                onApprove={() => { if (ready && !approval.isMarketplaceApproved) approval.handleApprove(); }}
                onList={() => { if (ready && approval.isMarketplaceApproved && price.amount !== undefined) listing.handleListing(); }}
                isConnected={true}
                isOwner={approval.isOwner}
                isMarketplaceApproved={approval.isMarketplaceApproved}
                isChecking={isChecking}
                isCheckingError={isCheckingError}
                isApprovalPending={approval.isApprovalPending}
                isApprovalConfirming={approval.isApprovalConfirming}
                isListingPending={listing.isListingPending}
                isListingConfirming={listing.isListingConfirming}
                isListed={isListed}
                listingTransactionHash={listing.receipt?.transactionHash}
                priceError={startingPrice ? price.error : undefined}
                approvalError={errorMessage(approval.approvalError || approval.approvalConfirmationError)}
                listingError={errorMessage(listing.listingError || listing.listingConfirmingError)}
            />
            {!isListed && (listing.hash || approval.hash) && (
                <p className={styles.status}>
                    <a className={styles.link} href={`https://sepolia.etherscan.io/tx/${listing.hash || approval.hash}`} target="_blank" rel="noopener noreferrer">
                        View {listing.hash ? "listing" : "approval"} transaction on Etherscan
                    </a>
                </p>
            )}
        </>
    );
}
