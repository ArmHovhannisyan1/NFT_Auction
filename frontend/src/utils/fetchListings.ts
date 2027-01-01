import "server-only";
import { isAddress, maxUint256 } from "viem";

export type Listing = {
    nftContract: `0x${string}`;
    tokenId: string;
};

type ListingQueryResponse = {
    data?: {
        allMarketplaceNftIsListeds?: {
            nodes?: unknown;
        } | null;
    } | null;
    errors?: { message: string }[];
};

const GET_LISTED_AUCTIONS =
    `query Listings {
  allMarketplaceNftIsListeds {
    nodes {
      nftContract
      tokenId
    }
  }
}
`

function isListing(value: unknown): value is Listing {
    if (typeof value !== "object" || value === null) return false;

    const listing = value as Record<string, unknown>;
    return (
        typeof listing.nftContract === "string" && isAddress(listing.nftContract, { strict: false }) &&
        typeof listing.tokenId === "string" && /^\d{1,78}$/.test(listing.tokenId) &&
        BigInt(listing.tokenId) <= maxUint256
    );
}

export async function fetchListings(): Promise<Listing[]> {
    const endpoint = process.env.GRAPHQL_API_URL;
    if (!endpoint) throw new Error("GRAPHQL_API_URL is not configured.");

    const credentials = process.env.GRAPHQL_BASIC_AUTH;
    const headers = new Headers({ "Content-Type": "application/json" });
    if (credentials) headers.set("Authorization", `Basic ${Buffer.from(credentials).toString("base64")}`);

    const response = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
            query: GET_LISTED_AUCTIONS
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
    });
    // An HTTP failure might contain HTML rather than JSON.
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }

    const payload: ListingQueryResponse | null = await response.json();
    if (payload?.errors?.length) {
        throw new Error(`GraphQL error: ${payload.errors.map((error) => error.message).join(", ")}`);
    }

    const listings = payload?.data?.allMarketplaceNftIsListeds?.nodes;
    if (!Array.isArray(listings) || !listings.every(isListing)) {
        throw new Error("GraphQL returned an invalid listings response.");
    }

    const unique = new Map<string, Listing>();
    for (const listing of listings) {
        const nftContract = listing.nftContract.toLowerCase() as Listing["nftContract"];
        const tokenId = BigInt(listing.tokenId).toString();
        unique.set(`${nftContract}:${tokenId}`, { nftContract, tokenId });
    }
    return [...unique.values()];
}

