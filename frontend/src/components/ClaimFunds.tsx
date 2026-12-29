"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import { BaseError, parseAbi, parseUnits } from "viem";
import { sepolia } from "viem/chains";
import { useAccount, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { chainToContract } from "@/constants/contractAddresses";

const mintAbi = parseAbi(["function mint(address account, uint256 amount)"]);

export default function ClaimFunds() {
  const { address, chainId } = useAccount();
  const { openConnectModal } = useConnectModal();
  const network = useSwitchChain();
  const mint = useWriteContract();
  const confirmation = useWaitForTransactionReceipt({ chainId: sepolia.id, hash: mint.data });
  const wrongNetwork = Boolean(address && chainId !== sepolia.id);
  const switching = wrongNetwork && network.isPending;
  const waiting = mint.isPending || switching || confirmation.isLoading;
  const error = mint.error || confirmation.error || (wrongNetwork && network.error);

  function claim() {
    if (!address) return openConnectModal?.();
    if (wrongNetwork) return network.switchChain({ chainId: sepolia.id });
    mint.writeContract({
      account: address, chainId: sepolia.id, address: chainToContract[sepolia.id].mockUsdc,
      abi: mintAbi, functionName: "mint", args: [address, parseUnits("100", 6)],
    });
  }

  return <div className="space-y-2">
    <button type="button" className="action" onClick={claim} disabled={waiting || (!address && !openConnectModal)}>
      {mint.isPending ? "Confirm in wallet…" : confirmation.isLoading ? "Confirming claim…" :
        switching ? "Switching network…" : wrongNetwork ? "Switch to Sepolia" : "Get 100 test USDCM"}
    </button>
    <div aria-live="polite" className="max-w-prose text-sm text-muted">
      {wrongNetwork && <p>You can also select Sepolia in your wallet and return here.</p>}
      {(mint.isPending || switching) && <p>Check your wallet for a request. Return here after approving or rejecting it.</p>}
      {confirmation.data?.status === "success" && <p>Claim confirmed · 100 USDCM</p>}
      {error && <p className="break-words text-clay">{error instanceof BaseError ? error.shortMessage : error.message}</p>}
      {mint.data && <a className="underline" href={`https://sepolia.etherscan.io/tx/${mint.data}`} target="_blank" rel="noreferrer">View claim on Etherscan</a>}
    </div>
  </div>;
}
