import type { Address } from "viem";
import { marketplaceAbi } from "@/constants/abis/marketplaceAbi";
import { chainToContract } from "@/constants/contractAddresses";
import { useChainId, useWaitForTransactionReceipt, useWriteContract } from "wagmi";

export function usePlaceBid(bidAmount: bigint, nftContract: Address, tokenId: bigint) {
    const {writeContract,isPending: isBiddingPending,error: biddingError,data:hash} = useWriteContract()
    const {data:receipt,isLoading: isBiddingConfirming, error: biddingConfirmationError} = useWaitForTransactionReceipt({hash})

    const chainId = useChainId()
    const marketplaceAddress = chainToContract[chainId]['marketplace']

    const handleBidding = () => {
        writeContract({
            address: marketplaceAddress,
            abi: marketplaceAbi,
            functionName: 'placeBid',
            args: [bidAmount,nftContract,tokenId]
        })
    }

    return {
        handleBidding,
        hash,
        receipt,
        isBiddingPending,
        biddingError,
        isBiddingConfirming,
        biddingConfirmationError
    }
}