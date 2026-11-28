import { createNftAbi } from "@/constants/abis/createNftAbi";
import { chainToContract } from "@/constants/contractAddresses";
import { useEffect } from "react";
import { useAccount, useChainId, useReadContract, useWaitForTransactionReceipt, useWriteContract } from "wagmi";

export function useNftApproval(nftContract: `0x${string}`, tokenId: bigint) {
    const chainId = useChainId();
    const marketplaceAddress = chainToContract[chainId]['marketplace']
    const { writeContract, data: hash, isPending: isApprovalPending, error: approvalError } = useWriteContract()
    const { data: receipt, isLoading: isApprovalConfirming, error: approvalConfirmationError } = useWaitForTransactionReceipt({ hash });

    const { address } = useAccount();

    const { data: ownerOfNft, isLoading: ownerLoading, isError: ownerError } = useReadContract({
        address: nftContract,
        abi: createNftAbi,
        functionName: 'ownerOf',
        args: [tokenId]
    });
    const { data: ownerOfApprovedNft, isLoading: approvedLoading, isError: approvedError, refetch: refetchApprovedNft } = useReadContract({
        address: nftContract,
        abi: createNftAbi,
        functionName: 'getApproved',
        args: [tokenId]
    });
    const { data: ownerOfAllApprovedNft, isLoading: allApprovedLoading, isError: allApprovedError } = useReadContract({
        address: nftContract,
        abi: createNftAbi,
        functionName: 'isApprovedForAll',
        args: [ownerOfNft as `0x${string}`, marketplaceAddress as `0x${string}`],
        query: {
            enabled: Boolean(ownerOfNft)
            // enabled: false (pause the query) Boolean(undefined) == false
            // enabled: true (run the query)
        }
    });

    const handleApprove = () => {
        writeContract({
            address: nftContract,
            abi: createNftAbi,
            functionName: 'approve',
            args: [marketplaceAddress as `0x${string}`, tokenId]
        })
    }

    useEffect(() => {
        if(receipt) refetchApprovedNft()
    }, [receipt,refetchApprovedNft])

    const isChecking = approvedLoading || ownerLoading || allApprovedLoading
    const isCheckingError = approvedError || ownerError || allApprovedError

    const isOwner = Boolean(
        address &&
        ownerOfNft &&
        ownerOfNft.toLowerCase() === address.toLowerCase()
    );
    const isMarketplaceApproved =
        ownerOfApprovedNft?.toLowerCase() === marketplaceAddress.toLowerCase() ||
        ownerOfAllApprovedNft === true;

    return {
        handleApprove,
        refetchApprovedNft,
        hash,
        receipt,
        isOwner,
        isMarketplaceApproved,
        isChecking,
        isCheckingError,
        isApprovalPending,
        approvalError,
        isApprovalConfirming,
        approvalConfirmationError
    }

}