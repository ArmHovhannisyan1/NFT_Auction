import assert from "node:assert/strict";
import test from "node:test";
import { parseListingPrice } from "./listingPrice.ts";

test("prices retain all six decimals without floating-point precision loss", () => {
    for (const [value, expected] of [
        ["10.50", 10500000n],
        ["0.000001", 1n],
        [" .5 ", 500000n],
        ["00010.500000", 10500000n],
        ["9007199254740993.123456", 9007199254740993123456n],
    ]) assert.equal(parseListingPrice(value).amount, expected);
});

test("invalid and overprecise prices are rejected instead of rounded", () => {
    for (const value of ["", " ", "0", "0.000000", "-1", "+1", "1e6", "1,000", "NaN", "1.0000001", "0.0000009", "1.2.3"]) {
        assert.equal(typeof parseListingPrice(value).error, "string", value);
        assert.equal(parseListingPrice(value).amount, undefined, value);
    }
});

test("the largest uint256 amount is accepted and the next smallest unit is rejected", () => {
    const maximum = (1n << 256n) - 1n;
    const asDecimal = (value) => `${value / 1000000n}.${(value % 1000000n).toString().padStart(6, "0")}`;
    assert.equal(parseListingPrice(asDecimal(maximum)).amount, maximum);
    assert.equal(typeof parseListingPrice(asDecimal(maximum + 1n)).error, "string");
    assert.equal(typeof parseListingPrice("9".repeat(1000)).error, "string");
});
