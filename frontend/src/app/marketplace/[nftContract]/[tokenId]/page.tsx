import Link from "next/link";
import { notFound } from "next/navigation";
import { isAddress, maxUint256 } from "viem";
import AuctionView from "../../AuctionView";
import styles from "../../marketplace.module.css";

export default async function AuctionPage({ params }: {
    params: Promise<{ nftContract: string; tokenId: string }>;
}) {
    const { nftContract, tokenId } = await params;
    if (!isAddress(nftContract) || !/^\d{1,78}$/.test(tokenId) || BigInt(tokenId) > maxUint256) notFound();

    return (
        <main className={styles.page}>
            <Link className={styles.textLink} href="/marketplace">All listings</Link>
            <AuctionView key={`${nftContract}:${tokenId}`} nftContract={nftContract} tokenId={tokenId} />
        </main>
    );
}
