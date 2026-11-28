import Link from "next/link";
import { notFound } from "next/navigation";
import { isAddress, maxUint256 } from "viem";
import { NftListingPanel } from "@/components/NftListingPanel";

export default async function SellPage({ params }: {
    params: Promise<{ nftContract: string; tokenId: string }>;
}) {
    const { nftContract, tokenId } = await params;
    if (!isAddress(nftContract) || !/^\d{1,78}$/.test(tokenId) || BigInt(tokenId) > maxUint256) notFound();

    return (
        <main style={{ maxWidth: 720, margin: "0 auto", padding: "32px 20px 64px" }}>
            <Link href="/mint" style={{ display: "inline-block", marginBottom: 24, color: "#93c5fd" }}>Back to your collections</Link>
            <NftListingPanel nftContract={nftContract} tokenId={BigInt(tokenId)} />
        </main>
    );
}
