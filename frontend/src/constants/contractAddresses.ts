import type { Address } from "viem";

interface ContractsConfig {
    [chainId: number]: {
        marketplace: Address
        nftFactory: Address
        mockUsdc: Address
    }
}

export const chainToContract: ContractsConfig = {
    11155111: {
        marketplace: "0xf44ED197dFC90f081fC2900271eEF43C61CBa842",
        nftFactory: "0x7B943212C3358Dfe3510D0c5365593373F83d817",
        mockUsdc: "0xAC44780C5Bb909Ea880ca1c0Eb0bC0271e987e6f",
    },
}
