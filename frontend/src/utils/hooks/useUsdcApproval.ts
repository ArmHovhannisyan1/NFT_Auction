import { chainToContract } from "@/constants/contractAddresses";
import { useEffect } from "react";
import { erc20Abi } from "viem";
import { useAccount, useChainId, useReadContract, useWaitForTransactionReceipt, useWriteContract } from "wagmi";

export function useUsdcApproval(usdcAmount: bigint) {
    const { writeContract, isPending: isUsdcApprovalPending, error: usdcApprovalError, data: hash } = useWriteContract()
    const { data: receipt, isLoading: isUsdcApprovalConfirming, error: usdcApprovalConfirmationError } = useWaitForTransactionReceipt({ hash })

    const { address } = useAccount()

    const chainId = useChainId()
    const mockUsdcAddress = chainToContract[chainId]['mockUsdc']
    const marketplaceAddress = chainToContract[chainId]['marketplace']

    const { data: balanceOfUser, isPending: isUserBalancePending, refetch: refetchBalance, isError: userBalanceError } = useReadContract({
        address: mockUsdcAddress,
        abi: erc20Abi,
        functionName: 'balanceOf',
        args: address ? [address] : undefined,
        query: { enabled: Boolean(address), refetchInterval: 12000 }
    })

    const { data: approvedAmount, isFetching: isAllowancePending, isError: allowanceError, refetch: refetchApprovedUsdc } = useReadContract({
        address: mockUsdcAddress,
        abi: erc20Abi,
        functionName: 'allowance',
        args: address ? [address, marketplaceAddress] : undefined,
        query: { enabled: Boolean(address), refetchInterval: 12000 }
    })

    const handleUsdcApprove = () => {
        writeContract({
            address: mockUsdcAddress,
            abi: erc20Abi,
            functionName: 'approve',
            args: [marketplaceAddress, usdcAmount]
        })
    }

    useEffect(() => {
        if (receipt) refetchApprovedUsdc();
    }, [receipt, refetchApprovedUsdc])

    return {
        handleUsdcApprove,
        refetchApprovedUsdc,
        hash,
        receipt,
        isUsdcApprovalPending,
        usdcApprovalError,
        isUsdcApprovalConfirming,
        usdcApprovalConfirmationError,
        balanceOfUser,
        refetchBalance,
        isUserBalancePending,
        userBalanceError,
        approvedAmount,
        isAllowancePending,
        allowanceError
    }
}