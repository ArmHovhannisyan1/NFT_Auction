import { marketplaceAbi } from "@/constants/abis/marketplaceAbi";
import { chainToContract } from "@/constants/contractAddresses";
import { Address } from "viem";
import { useChainId, useWaitForTransactionReceipt, useWriteContract } from "wagmi";

export function useFinalizeAction(nftContract: Address, tokenId: bigint) {
    const { writeContract, data: hash, isPending: isFinalizingPending, error: finalizingError } = useWriteContract();
    const { isPending: isFinalizingReceiptPending, error: finalizingReceiptError } = useWaitForTransactionReceipt({ hash })
    const chainId = useChainId()
    const marketplaceAddress = chainToContract[chainId]['marketplace']
    const handleFinalizing = () => {
        writeContract({
            address: marketplaceAddress,
            abi: marketplaceAbi,
            functionName: 'finalizeAuction',
            args: [nftContract, tokenId]
        })
    }

    return {
        handleFinalizing,
        hash,
        isFinalizingPending,
        finalizingError,
        isFinalizingReceiptPending,
        finalizingReceiptError
    }
}