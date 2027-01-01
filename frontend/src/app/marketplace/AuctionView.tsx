"use client";

import ClaimFunds from "@/components/ClaimFunds";
import { useEffect, useState } from "react";
import { BaseError, formatUnits, isAddressEqual, zeroAddress, type Address } from "viem";
import { sepolia } from "viem/chains";
import { useAccount, useReadContract } from "wagmi";
import { ConnectWalletButton } from "@/components/ConnectWalletButton";
import { marketplaceAbi } from "@/constants/abis/marketplaceAbi";
import { chainToContract } from "@/constants/contractAddresses";
import { useFinalizeAction, usePlaceBid, useUsdcApproval } from "@/utils/hooks";
import { useCancelListing } from "@/utils/hooks/useCancelListing";
import { parseListingPrice } from "@/utils/listingPrice";
import { Artwork, AuctionDetails, useAuction, useAuctionClock, useNftMetadata } from "./ListingsBrowser";
import styles from "./marketplace.module.css";

const contracts = chainToContract[sepolia.id];
type Auction = NonNullable<ReturnType<typeof useAuction>["data"]>;

export default function AuctionView({ nftContract, tokenId }: { nftContract: Address; tokenId: string }) {
    const { data, isLoading, error, refetch } = useAuction(nftContract, tokenId, true);
    const artwork = useNftMetadata(nftContract, tokenId);
    const { address, chainId } = useAccount();
    const listed = data && data.seller !== zeroAddress;
    const active = Boolean(listed && data.auctionState === 1);
    const clock = useAuctionClock(data);
    const expired = Boolean(active && data && clock.timestamp !== undefined && clock.timestamp >= data.deadline);
    const onSepolia = Boolean(address && chainId === sepolia.id);
    const canCancel = Boolean(listed && address && data.auctionState === 0 && isAddressEqual(address, data.seller));

    return (
        <article className={styles.liveCard}>
            <Artwork {...artwork} tokenId={tokenId} />
            <div className={styles.cardBody}>
                <h1 className={styles.cardTitle}>NFT #{tokenId} · Sepolia</h1>
                <dl className={styles.details}>
                    <div><dt>Collection</dt><dd className={styles.address}>{nftContract}</dd></div>
                    {listed && <>
                        <div><dt>Seller</dt><dd className={styles.address}>{data.seller}</dd></div>
                        <div><dt>Starting price</dt><dd>{formatUnits(data.startingPrice, 6)} USDCM</dd></div>
                        {data.highestBidder !== zeroAddress &&
                            <div><dt>{data.auctionState === 2 ? "Winner" : "Highest bidder"}</dt>
                                <dd className={styles.address}>{data.highestBidder}</dd></div>}
                    </>}
                    <AuctionDetails data={data} isLoading={isLoading} error={error} blockTimestamp={clock.timestamp} />
                </dl>
                {listed && data.auctionState !== 2 && (
                    !address || !onSepolia ? (
                        <div className={styles.bid}>
                            <p>{address ? "Switch to Sepolia" : "Connect a wallet"} {expired ? "to finalize the auction." : "to bid."}</p>
                            <ConnectWalletButton />
                        </div>
                    ) : isAddressEqual(address, data.seller) ? (
                        !expired && <p className={styles.bid}>You’re the seller. Share this page with a bidder.</p>
                    ) : (
                        <BidForm key={address} auction={data} bidder={address} refresh={refetch} expired={expired}
                            readFailed={Boolean(error) || clock.isError}
                            waitingForBlock={active && clock.timestamp === undefined} />
                    )
                )}
                {listed && onSepolia && (
                    <FinalizeAuction key={`${address}:${nftContract}:${tokenId}`} auction={data} refresh={refetch}
                        expired={expired} readFailed={Boolean(error) || clock.isError} />
                )}
                {onSepolia && (
                    <CancelListing key={`${address}:${nftContract}:${tokenId}`} nftContract={nftContract}
                        tokenId={BigInt(tokenId)} canCancel={canCancel} readFailed={Boolean(error)} refresh={refetch} />
                )}
            </div>
        </article>
    );
}

function CancelListing({ nftContract, tokenId, canCancel, readFailed, refresh }: {
    nftContract: Address; tokenId: bigint; canCancel: boolean; readFailed: boolean; refresh: () => Promise<unknown>;
}) {
    const {
        handleCanceling, hash, isCancelingPending, cancelingError,
        isCancelingReceiptPending, cancelingReceiptError,
    } = useCancelListing(nftContract, tokenId);
    const waitingForReceipt = Boolean(hash && isCancelingReceiptPending);
    const confirmed = Boolean(hash && !isCancelingReceiptPending && !cancelingReceiptError);
    const failure = cancelingError || cancelingReceiptError;

    useEffect(() => {
        if (confirmed) void refresh();
    }, [confirmed, hash, refresh]);

    if (!canCancel && !hash && !isCancelingPending && !failure) return null;

    return (
        <div className={styles.bid}>
            {canCancel && (
                <button type="button" className={styles.openAuction} onClick={handleCanceling}
                    disabled={readFailed || isCancelingPending || waitingForReceipt || confirmed}>
                    Cancel listing
                </button>
            )}
            <div role="status">
                {isCancelingPending ? "Confirm cancellation in your wallet…"
                    : waitingForReceipt ? "Waiting for cancellation confirmation…"
                    : confirmed ? "Listing canceled." : null}
            </div>
            {failure && <p role="alert" className={styles.readError}>
                {failure instanceof BaseError ? failure.shortMessage : failure.message}
            </p>}
            {hash && <a className={styles.textLink} href={`https://sepolia.etherscan.io/tx/${hash}`}
                target="_blank" rel="noreferrer">View cancellation on Etherscan</a>}
        </div>
    );
}

function FinalizeAuction({ auction, refresh, expired, readFailed }: {
    auction: Auction; refresh: () => Promise<unknown>; expired: boolean; readFailed: boolean;
}) {
    const {
        handleFinalizing, hash, isFinalizingPending, finalizingError,
        isFinalizingReceiptPending, finalizingReceiptError,
    } = useFinalizeAction(auction.nftContract, auction.tokenId);
    const waitingForReceipt = Boolean(hash && isFinalizingReceiptPending);
    // The receipt query is pending before it has a hash. Wagmi reports a reverted receipt as an error.
    const confirmed = Boolean(hash && !isFinalizingReceiptPending && !finalizingReceiptError);
    const failure = finalizingError || finalizingReceiptError;

    useEffect(() => {
        if (confirmed) void refresh();
    }, [confirmed, hash, refresh]);

    if (!expired && !hash && !isFinalizingPending) return null;

    return (
        <div className={styles.bid}>
            {expired && (
                <button type="button" className={styles.openAuction} onClick={handleFinalizing}
                    disabled={readFailed || isFinalizingPending || waitingForReceipt || confirmed}>
                    Finalize auction
                </button>
            )}
            <div role="status">
                {isFinalizingPending ? "Confirm finalization in your wallet…"
                    : waitingForReceipt ? "Waiting for finalization confirmation…"
                    : confirmed && auction.auctionState !== 2 ? "Finalization confirmed. Updating auction state…"
                    : null}
            </div>
            {failure && <p role="alert" className={styles.readError}>
                {failure instanceof BaseError ? failure.shortMessage : failure.message}
            </p>}
            {hash && <a className={styles.textLink} href={`https://sepolia.etherscan.io/tx/${hash}`}
                target="_blank" rel="noreferrer">View finalization on Etherscan</a>}
        </div>
    );
}

function BidForm({ auction, bidder, refresh, expired, readFailed, waitingForBlock }: {
    auction: Auction; bidder: Address; refresh: () => Promise<unknown>;
    expired: boolean; readFailed: boolean; waitingForBlock: boolean;
}) {
    const [input, setInput] = useState("");
    const price = parseListingPrice(input);
    const amount = price.amount ?? 0n;
    const token = useReadContract({
        address: contracts.marketplace, abi: marketplaceAbi, functionName: "usdc",
    });
    const approval = useUsdcApproval(amount);
    const bid = usePlaceBid(amount, auction.nftContract, auction.tokenId);
    const { refetchApprovedUsdc, refetchBalance, balanceOfUser, approvedAmount } = approval;
    const confirmed = bid.receipt?.status === "success";
    const refreshingAllowance = approval.isAllowancePending && Boolean(approval.receipt);

    useEffect(() => {
        if (confirmed) {
            void refresh();
            void refetchApprovedUsdc();
            void refetchBalance();
        }
    }, [confirmed, refresh, refetchApprovedUsdc, refetchBalance]);

    const minimum = (auction.highestBid > auction.startingPrice ? auction.highestBid : auction.startingPrice) + 1n;
    const approved = approvedAmount !== undefined && approvedAmount >= amount && amount > 0n;
    const leading = isAddressEqual(auction.highestBidder, bidder);
    // The marketplace refunds the previous bid before collecting the full new bid.
    const available = (balanceOfUser ?? 0n) + (leading ? auction.highestBid : 0n);
    const pending = approval.isUsdcApprovalPending || approval.isUsdcApprovalConfirming ||
        bid.isBiddingPending || bid.isBiddingConfirming;
    const readError = readFailed || token.isError || approval.userBalanceError || approval.allowanceError;
    const loading = !token.data || balanceOfUser === undefined || approvedAmount === undefined || waitingForBlock;
    const mismatch = token.data && !isAddressEqual(token.data, contracts.mockUsdc);
    const disabled = pending || refreshingAllowance || readError || loading || mismatch || expired || amount < minimum || amount > available;
    const failure = approval.usdcApprovalError || approval.usdcApprovalConfirmationError ||
        bid.biddingError || bid.biddingConfirmationError;
    const walletPending = approval.isUsdcApprovalPending || bid.isBiddingPending;

    function feedback() {
        if (walletPending) return "Confirm in your wallet…";
        if (approval.isUsdcApprovalConfirming) return "Waiting for approval confirmation…";
        if (bid.isBiddingConfirming) return "Waiting for bid confirmation…";
        if (expired) return "Bidding has ended.";
        if (readError) return "Could not verify the auction or wallet. Refresh to try again.";
        if (mismatch) return "This auction uses a different payment token. USDCM bidding is unavailable.";
        if (loading || refreshingAllowance) return "Checking balance and allowance…";
        if (leading && amount === auction.highestBid) return "You’re the highest bidder.";
        if (!input) return "Enter a bid above the starting price and highest bid.";
        if (price.error) return price.error;
        if (amount < minimum) return "Your bid must exceed the current price.";
        if (amount > available) return "Insufficient mock USDC for this bid.";
        if (!approved) return auction.auctionState === 1
            ? "Approve USDCM, then place your bid. Both transactions need time to confirm before the deadline."
            : "Approve USDCM first. The one-minute auction starts when the first bid confirms.";
        return "Your allowance covers this bid.";
    }

    if (expired && !pending && !failure) return null;

    return (
        <form className={styles.bid} onSubmit={(event) => {
            event.preventDefault();
            if (disabled) return;
            if (approved) bid.handleBidding();
            else approval.handleUsdcApprove();
        }}>
            <label htmlFor="bid-amount">Your bid (USDCM)</label>
            <input id="bid-amount" inputMode="decimal" placeholder={formatUnits(minimum, 6)}
                value={input} disabled={pending || expired || mismatch}
                onChange={event => setInput(event.target.value)} aria-describedby="bid-status" />
            <p>Minimum {formatUnits(minimum, 6)} USDCM</p>
            {balanceOfUser !== undefined && <p>Wallet balance {formatUnits(balanceOfUser, 6)} USDCM</p>}
            {!mismatch && balanceOfUser !== undefined && (available < minimum || available < amount) && <ClaimFunds />}
            {leading && <p>Your current bid is refunded when you raise it.</p>}
            <button type="submit" className={styles.openAuction} disabled={disabled}>
                {pending ? "Processing…" : approved ? "Place bid" : "Approve USDCM"}
            </button>
            <p role="status" id="bid-status">{feedback()}</p>
            {failure && <p role="alert" className={styles.readError}>
                {failure instanceof BaseError ? failure.shortMessage : failure.message}
            </p>}
            {approval.hash && <a className={styles.textLink} href={`https://sepolia.etherscan.io/tx/${approval.hash}`} target="_blank" rel="noreferrer">View approval on Etherscan</a>}
            {bid.hash && <a className={styles.textLink} href={`https://sepolia.etherscan.io/tx/${bid.hash}`} target="_blank" rel="noreferrer">{confirmed ? "Bid confirmed" : "View bid"} on Etherscan</a>}
        </form>
    );
}
