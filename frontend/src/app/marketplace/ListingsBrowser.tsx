"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Listing } from "@/utils/fetchListings";
import styles from "./marketplace.module.css";
import { useBlock, useReadContract, useReadContracts } from "wagmi";
import { zeroAddress } from "viem";
import { sepolia } from "viem/chains";
import { chainToContract } from "@/constants/contractAddresses";
import { marketplaceAbi } from "@/constants/abis/marketplaceAbi";
import { createNftAbi } from "@/constants/abis/createNftAbi";

type ListingsBrowserProps = {
    listings: Listing[];
    failed?: boolean;
};

type Auction = {
    seller: `0x${string}`;
    auctionState: number;
    startTime: bigint;
    deadline: bigint;
};
// Format the mock token's six decimal places without losing integer precision.
function formatPrice(raw: string) {
    const padded = raw.padStart(7, "0");
    const whole = padded.slice(0, -6).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    const fraction = padded.slice(-6).replace(/0+$/, "");
    return fraction ? `${whole}.${fraction}` : whole;
}

function auctionRead(nftContract: Listing["nftContract"], tokenId: string) {
    return {
        chainId: sepolia.id,
        address: chainToContract[sepolia.id].marketplace,
        abi: marketplaceAbi,
        functionName: "getIdToAuction",
        args: [nftContract, BigInt(tokenId)],
    } as const;
}

export function useAuction(nftContract: Listing["nftContract"], tokenId: string, live = false) {
    return useReadContract({
        ...auctionRead(nftContract, tokenId),
        query: { refetchInterval: live ? 6000 : false }
    });
}
export function useNftMetadata(nftContract: `0x${string}`, tokenId: string) {
    const { data, isLoading, error } = useReadContract({
        address: nftContract,
        abi: createNftAbi,
        functionName: "tokenURI",
        args: [BigInt(tokenId)]
    })

    if (isLoading) return { image: undefined, isLoading: true, isError: false }
    if (error) return { image: undefined, isLoading: false, isError: true }

    if (data) {
        try {
            const base64 = data.split(',')[1]
            const jsonString = window.atob(base64)
            const metadata = JSON.parse(jsonString)
            if (typeof metadata.image !== "string" || !metadata.image.trim()) {
                return { image: undefined, isLoading: false, isError: true };
            }
            return {
                image: metadata.image || null,
                isLoading: false,
                isError: false
            }
        } catch {
            return { image: null, isLoading: false, isError: true }
        }
    }

    return { image: undefined, isLoading: false, isError: false }
}

export function useAuctionClock(auction: Auction | undefined) {
    const active = auction?.auctionState === 1;
    const block = useBlock({
        chainId: sepolia.id,
        query: { enabled: active, refetchInterval: active ? 6000 : false },
    });
    const timestamp = block.data?.timestamp;
    return {
        timestamp: active && timestamp !== undefined && timestamp >= auction.startTime ? timestamp : undefined,
        isError: active && block.isError,
    };
}

function auctionStatus(auction: Auction | undefined, timestamp: bigint | undefined) {
    if (!auction) return;
    if (auction.seller === zeroAddress) return "unavailable"

    if (auction?.auctionState == 0) return "awaiting-first-bid"

    if (auction.auctionState === 1 && timestamp !== undefined && timestamp >= auction.deadline) return "awaiting-finalization"

    else if (auction?.auctionState == 2) return "finalized"

    else return "active"
}

const statusLabels = {
    unavailable: "Unavailable",
    "awaiting-first-bid": "Awaiting first bid",
    "awaiting-finalization": "Awaiting finalization",
    finalized: "Finalized",
    active: "Active",
};

function formatCountdown(deadline: bigint, now: bigint) {
    const remaining = deadline > now ? deadline - now : 0n;
    const hours = remaining / 3600n;
    const minutes = (remaining % 3600n) / 60n;
    const seconds = remaining % 60n;
    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

export function AuctionDetails({ data, isLoading, error, blockTimestamp }: {
    data: ReturnType<typeof useAuction>["data"];
    isLoading: boolean;
    error: ReturnType<typeof useAuction>["error"];
    blockTimestamp: bigint | undefined;
}) {
    const status = !isLoading && !error && data
        ? auctionStatus(data, blockTimestamp)
        : undefined;

    return (
        <>
            <div>
                <dt>Current auction state</dt>
                <dd aria-live="polite">
                    {error ? (
                        <span className={styles.readError} role="alert">
                            Unable to read auction state. Reload the page to try again.
                        </span>
                    ) : isLoading ? (
                        <span className={styles.stateHint}>Loading auction state...</span>
                    ) : status ? (
                        <span className={styles.statusBadge} data-status={status}>
                            {statusLabels[status]}
                        </span>
                    ) : (
                        <span className={styles.stateHint}>Auction state is not available.</span>
                    )}
                </dd>
            </div>
            {status && status !== "unavailable" && data && (
                <>
                    <div>
                        <dt>{status === "finalized" ? "Winning bid" : "Highest bid"}</dt>
                        <dd className={styles.price}>
                            {data.highestBid === 0n ? (
                                <span>No bids yet</span>
                            ) : (
                                <>{formatPrice(data.highestBid.toString())} <span>USDCM</span></>
                            )}
                        </dd>
                    </div>
                    {status === "active" && (
                        <div>
                            <dt>Time remaining at latest Sepolia block</dt>
                            <dd className={styles.countdown} role="timer" aria-live="off">
                                {blockTimestamp === undefined ? "—" : formatCountdown(data.deadline, blockTimestamp)}
                            </dd>
                        </div>
                    )}
                    <div>
                        <dt>About this status</dt>
                        <dd className={styles.stateHint}>
                            {status === "awaiting-first-bid" && "The first confirmed bid starts the one-minute auction."}
                            {status === "awaiting-finalization" && "The deadline has passed. Someone must finalize the auction."}
                            {status === "active" && "The timer updates with Sepolia blocks. Allow time for your bid to confirm."}
                            {status === "finalized" && "This auction has been settled."}
                        </dd>
                    </div>
                </>
            )}
        </>
    );
}

export function Artwork({ image, isLoading, isError, tokenId }: {
    image: string | null | undefined;
    isLoading: boolean;
    isError: boolean;
    tokenId: string;
}) {
    const [failedImage, setFailedImage] = useState<string | null>(null);
    const canShowImage = !isLoading && !isError && image && failedImage !== image;

    return (
        <div className={styles.artwork} aria-busy={isLoading}>
            {canShowImage ? (
                // On-chain SVG data URIs are displayed directly without an image optimizer.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    className={styles.artworkImage}
                    src={image}
                    alt={`Artwork for NFT #${tokenId}`}
                    width={240}
                    height={240}
                    loading="lazy"
                    decoding="async"
                    onError={() => setFailedImage(image)}
                />
            ) : (
                <div className={styles.artworkPlaceholder} role="status">
                    <span className={styles.tokenNumber}>#{tokenId}</span>
                    <span className={styles.previewCaption}>
                        {isLoading ? "Loading artwork..." : isError || (image && failedImage === image)
                            ? "Artwork unavailable" : "No artwork available"}
                    </span>
                </div>
            )}
        </div>
    );
}

type CatalogAuction = NonNullable<ReturnType<typeof useAuction>["data"]>;

function ListingCard({ listing, auction }: { listing: Listing; auction: CatalogAuction }) {
    const clock = useAuctionClock(auction);
    const { image, isLoading: loading, isError } = useNftMetadata(listing.nftContract, listing.tokenId)

    return (
        <article className={styles.card}>
            <Artwork
                image={image}
                isLoading={loading}
                isError={isError}
                tokenId={listing.tokenId}
            />

            <div className={styles.cardBody}>
                <h2 className={styles.cardTitle}>NFT #{listing.tokenId}</h2>
                <dl className={styles.details}>
                    <div>
                        <dt>Collection</dt>
                        <dd className={styles.address}>{listing.nftContract}</dd>
                    </div>
                    <div>
                        <dt>Listed by</dt>
                        <dd className={styles.address}>{auction.seller}</dd>
                    </div>
                    <div className={styles.priceRow}>
                        <dt>Starting price</dt>
                        <dd className={styles.price}>
                            {formatPrice(auction.startingPrice.toString())} <span>USDCM</span>
                        </dd>
                    </div>
                    <AuctionDetails data={auction} isLoading={false} error={null} blockTimestamp={clock.timestamp} />
                </dl>
                <Link className={styles.openAuction} href={`/marketplace/${listing.nftContract}/${listing.tokenId}`}>View auction</Link>
            </div>
        </article>
    );
}

export default function ListingsBrowser({ listings, failed = false }: ListingsBrowserProps) {
    const [search, setSearch] = useState("");
    const [isRefreshing, startTransition] = useTransition();
    const router = useRouter();
    const query = search.trim().toLowerCase();

    const auctionReads = useReadContracts({
        contracts: listings.map(({ nftContract, tokenId }) => auctionRead(nftContract, tokenId)),
        query: { enabled: listings.length > 0 },
    });
    const readFailed = auctionReads.isError || auctionReads.data?.some(read => read.status === "failure");

    // Index data discovers NFTs. A cleared seller means the listing has been canceled.
    const auctions = listings.flatMap((listing, index) => {
        const read = auctionReads.data?.[index];
        if (read?.status !== "success" || read.result.seller === zeroAddress) return [];
        return [{ listing, auction: read.result }];
    });
    const visibleListings = auctions.filter(({ listing, auction }) =>
        [listing.nftContract, listing.tokenId, auction.seller].some(value => value.toLowerCase().includes(query)),
    );
    const refreshing = isRefreshing || auctionReads.isFetching;

    function refresh() {
        startTransition(() => router.refresh());
        if (listings.length > 0) void auctionReads.refetch();
    }

    return (
        <section aria-label="Auction listings" aria-busy={refreshing}>
            <div className={styles.toolbar}>
                <div className={styles.searchField}>
                    <label htmlFor="listing-search">Search listings</label>
                    <input
                        id="listing-search"
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Collection, seller address, or token ID"
                        disabled={failed || listings.length === 0}
                    />
                </div>
                <button
                    type="button"
                    className={styles.button}
                    onClick={refresh}
                    disabled={refreshing}
                >
                    {refreshing ? "Refreshing…" : failed ? "Try again" : "Refresh listings"}
                </button>
            </div>

            {failed ? (
                <div className={styles.emptyState} role="alert">
                    <h2>Unable to load listings</h2>
                    <p>The listing service could not be reached or returned an error. Please try again.</p>
                </div>
            ) : (
                <>
                    <p className={styles.resultCount} role="status" aria-live="polite">
                        {auctionReads.isLoading
                            ? "Checking auction status on Sepolia…"
                            : isRefreshing
                                ? "Refreshing listings…"
                                : `${visibleListings.length} of ${auctions.length} verified auctions shown`}
                    </p>

                    {readFailed && (
                        <p role="alert" className="mb-4 text-sm text-clay">
                            Some auction details could not be verified on Sepolia. Refresh listings to try again.
                        </p>
                    )}

                    {auctionReads.isLoading ? null : auctions.length === 0 && !readFailed ? (
                        <div className={styles.emptyState}>
                            <h2>No listings yet</h2>
                            <p>New auctions will appear here after they are listed and indexed.</p>
                            <Link href="/mint" className={styles.textLink}>Go to minting →</Link>
                        </div>
                    ) : visibleListings.length === 0 && auctions.length > 0 ? (
                        <div className={styles.emptyState}>
                            <h2>No matching listings</h2>
                            <p>Try a different collection, seller address, or token ID.</p>
                            <button type="button" className={styles.button} onClick={() => setSearch("")}>
                                Clear search
                            </button>
                        </div>
                    ) : (
                        <div className={styles.grid}>
                            {visibleListings.map(({ listing, auction }) => (
                                <ListingCard key={`${listing.nftContract}:${listing.tokenId}`} listing={listing} auction={auction} />
                            ))}
                        </div>
                    )}
                </>
            )}
        </section>
    );
}
