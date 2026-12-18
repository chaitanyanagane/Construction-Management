export const PAGE_SIZE = 20;
export type LedgerQuery = { page?: string; search?: string; status?: string };
export type LedgerPageProps = { searchParams: Promise<LedgerQuery> };
export type LedgerProps = { page: number; total: number; filter?: string; searchText?: string };

/** Reject malformed or excessively large database offsets. */
export function ledgerPage(value: unknown) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 && page < 100000000 ? page : 1;
}

/** Apply pagination only to ledgers, leaving bounded reporting ranges complete. */
export function pageWindow(page?: number): { skip?: number; take?: number } {
  return page === undefined ? {} : { skip: (ledgerPage(page) - 1) * PAGE_SIZE, take: PAGE_SIZE };
}
