import { marketplaceAbi } from "@/constants/abis/marketplaceAbi";
import { chainToContract } from "@/constants/contractAddresses";
import { Address } from "viem";
import { useChainId, useWaitForTransactionReceipt, useWriteContract } from "wagmi";

export function useCancelListing(nftContract: Address, tokenId: bigint) {
    const { writeContract, data: hash, isPending: isCancelingPending, error: cancelingError } = useWriteContract();
    const { isPending: isCancelingReceiptPending, error: cancelingReceiptError } = useWaitForTransactionReceipt({ hash })
    const chainId = useChainId()
    const marketplaceAddress = chainToContract[chainId]['marketplace']
    const handleCanceling = () => {
        writeContract({
            address: marketplaceAddress,
            abi: marketplaceAbi,
            functionName: 'cancelListing',
            args: [nftContract, tokenId]
        })
    }

    return {
        handleCanceling,
        hash,
        isCancelingPending,
        cancelingError,
        isCancelingReceiptPending,
        cancelingReceiptError
    }
}