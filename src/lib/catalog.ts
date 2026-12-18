/** Plant price list in Brass. Null requires an explicit price before billing. */
export const catalog: [string, string, number | null][] = [
  ["DUST", "Dust", 1500],
  ["6MM", "6 mm", 3200],
  ["10MM", "10 mm", 2300],
  ["20MM", "20 mm", 2100],
  ["GSB", "GSB", 2100],
  ["20MM-WASHID", "20MM WASHID", 2200],
  ["25MM", "25 mm", 2100],
  ["40MM", "40 mm", 2100],
  ["60MM", "60 mm", 2100],
  ["PLASTER", "Plaster Sand", null],
  ["20MM-VSI", "20 mm VSI", null],
];

/** Match size variations without confusing plain, washed and VSI materials. */
export function catalogKey(name: string) {
  return name
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .replace(/BASALTAGGREGATE$/, "")
    .replace(/^GSBGRANULARSUBBASE$/, "GSB")
    .replace(/^CRUSHERDUST$/, "DUST")
    .replace(/WASHED$/, "WASHID");
}
