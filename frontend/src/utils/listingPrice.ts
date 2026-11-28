import { maxUint256, parseUnits } from "viem";

type ListingPrice = { amount: bigint; error?: undefined } | { amount?: undefined; error: string };

export function parseListingPrice(input: string): ListingPrice {
    const value = input.trim();
    if (!value) return { error: "Enter a starting price." };
    if (!/^(?:\d+(?:\.\d{0,6})?|\.\d{1,6})$/.test(value)) {
        return { error: "Enter a positive decimal amount with at most six decimal places." };
    }
    // Strip leading zeros before bounding the integer part, avoiding oversized bigint parsing.
    const normalized = value.replace(/^0+(?=\d)/, "");
    if (normalized.split(".")[0].length > 78) return { error: "This price is too large." };
    const amount = parseUnits(normalized, 6);
    if (amount === 0n) return { error: "The starting price must be greater than zero." };
    if (amount > maxUint256) return { error: "This price is too large." };
    return { amount };
}
