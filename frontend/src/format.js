// 3239.4 -> "3,239.40", so every points value has the same number of
// decimals and columns line up
export function formatPoints(value) {
    return Number(value).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}
