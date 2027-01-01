"use client";

import Link from "next/link";
import { useId } from "react";
import styles from "./NftListingForm.module.css";

export type NftListingFormProps = {
    nftContract: string;
    tokenId: string;
    startingPrice: string;
    onPriceChange: (value: string) => void;
    onApprove: () => void;
    onList: () => void;
    isConnected: boolean;
    isOwner: boolean;
    isMarketplaceApproved: boolean;
    isChecking: boolean;
    isCheckingError: boolean;
    isApprovalPending: boolean;
    isApprovalConfirming: boolean;
    isListingPending: boolean;
    isListingConfirming: boolean;
    isListed: boolean;
    listingTransactionHash?: string;
    priceError?: string;
    approvalError?: string;
    listingError?: string;
};

// Presentation only: the parent supplies contract state and transaction callbacks.
export function NftListingForm(props: NftListingFormProps) {
    const id = useId();
    const {
        nftContract, tokenId, startingPrice, onPriceChange, onApprove, onList,
        isConnected, isOwner, isMarketplaceApproved, isChecking, isCheckingError,
        isApprovalPending, isApprovalConfirming, isListingPending,
        isListingConfirming, isListed, listingTransactionHash, priceError, approvalError, listingError,
    } = props;
    const busy = isChecking || isApprovalPending || isApprovalConfirming ||
        isListingPending || isListingConfirming;
    const canAct = isConnected && isOwner && !isCheckingError && !busy && !isListed;
    const canList = canAct && isMarketplaceApproved && Boolean(startingPrice.trim()) && !priceError;
    const status = isListingPending ? "Confirm the listing in your wallet."
        : isListingConfirming ? "Waiting for your listing to confirm…"
        : isApprovalPending ? "Confirm NFT approval in your wallet."
        : isApprovalConfirming ? "Waiting for NFT approval to confirm…"
        : !isConnected ? "Connect your wallet using the button in the navigation."
        : isChecking ? "Checking ownership and approval…"
        : isCheckingError ? "Could not verify ownership and approval. Try refreshing the page."
        : !isOwner ? "Only the current NFT owner can list this NFT."
        : isMarketplaceApproved ? "Marketplace approved. Your NFT is ready to list."
        : "Approve the marketplace to transfer this NFT when you list it.";

    return (
        <section className={styles.panel} aria-labelledby={`${id}-title`}>
            <header>
                <span className={styles.badge}>Sepolia · Mock USDC</span>
                <h2 id={`${id}-title`} className={styles.title}>List your NFT</h2>
                <p className={styles.description}>
                    Set a starting price. The auction timer begins when the first bid arrives.
                </p>
            </header>

            <dl className={styles.identity}>
                <div><dt>Collection</dt><dd>{nftContract}</dd></div>
                <div><dt>Token ID</dt><dd>{tokenId}</dd></div>
            </dl>

            {isListed ? (
                <div className={styles.success} role="status">
                    <h3>Listing confirmed on Sepolia</h3>
                    <p>It can take a minute or more to appear in Auctions. You can open and share the auction now.</p>
                    <div className="flex flex-wrap gap-x-5">
                        <Link href={`/marketplace/${nftContract}/${tokenId}`} className={styles.link}>View auction</Link>
                        {listingTransactionHash && (
                            <a className={styles.link}
                                href={`https://sepolia.etherscan.io/tx/${listingTransactionHash}`}
                                target="_blank" rel="noreferrer">View listing on Etherscan</a>
                        )}
                    </div>
                </div>
            ) : (
                <form onSubmit={(event) => {
                    event.preventDefault();
                    if (canList) onList();
                }}>
                    <label htmlFor={`${id}-price`} className={styles.label}>
                        Starting price <span>(USDCM)</span>
                    </label>
                    <input
                        id={`${id}-price`}
                        className={styles.input}
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="e.g. 10.50"
                        value={startingPrice}
                        onChange={(event) => onPriceChange(event.target.value)}
                        disabled={busy || !isConnected || !isOwner || isCheckingError}
                        aria-invalid={Boolean(priceError)}
                        aria-describedby={`${id}-price-help${priceError ? ` ${id}-price-error` : ""}`}
                        required
                    />
                    <p id={`${id}-price-help`} className={styles.help}>
                        Use mock USDC on Sepolia. Listing transfers this NFT into auction escrow.
                    </p>
                    {priceError && <p id={`${id}-price-error`} className={styles.error} role="alert">{priceError}</p>}

                    <div className={styles.actions}>
                        <button
                            className={styles.secondary}
                            type="button"
                            onClick={onApprove}
                            disabled={!canAct || isMarketplaceApproved}
                        >
                            {isApprovalPending ? "Confirm in wallet…"
                                : isApprovalConfirming ? "Confirming approval…"
                                : isMarketplaceApproved ? "Marketplace approved" : "Approve NFT"}
                        </button>
                        <button className={styles.primary} type="submit" disabled={!canList}>
                            {isListingPending ? "Confirm in wallet…"
                                : isListingConfirming ? "Confirming listing…" : "List NFT"}
                        </button>
                    </div>
                    <p className={styles.status} role="status" aria-live="polite">{status}</p>
                    {approvalError && <p className={styles.error} role="alert">Approval: {approvalError}</p>}
                    {listingError && <p className={styles.error} role="alert">Listing: {listingError}</p>}
                </form>
            )}
        </section>
    );
}
