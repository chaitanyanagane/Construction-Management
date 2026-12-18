export type StockTotals = {
  opening: number;
  production: number;
  adjustment: number;
  sold: number;
  unbilled: number;
};

/** Work in thousandths to match invoice precision. Linked loads are already in sold. */
export function remainingStock({ opening, production, adjustment, sold, unbilled }: StockTotals) {
  return (
    [opening, production, adjustment, -sold, -unbilled].reduce((n, v) => n + Math.round(v * 1000), 0) / 1000
  );
}
