import { marketplaceAbi } from "@/constants/abis/marketplaceAbi";
import { chainToContract } from "@/constants/contractAddresses";
import { useChainId, useWaitForTransactionReceipt, useWriteContract } from "wagmi";

export function useListNft(startingPrice: bigint, nftContract: `0x${string}`, tokenId: bigint) {
    const chainId = useChainId();
    const marketplaceAddress = chainToContract[chainId]['marketplace']
    const {writeContract, isPending: isListingPending, error: listingError, data:hash} = useWriteContract()
    const {data:receipt,isLoading: isListingConfirming, error: listingConfirmingError} = useWaitForTransactionReceipt({hash})

    const handleListing = () => {
        writeContract({
            address: marketplaceAddress as `0x${string}`,
            abi: marketplaceAbi,
            functionName: 'listNFT',
            args: [startingPrice, nftContract,tokenId]
        })
    }

    return {
        handleListing,
        hash,
        receipt,
        isListingPending,
        listingError,
        isListingConfirming,
        listingConfirmingError
    }
}