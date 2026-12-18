"use client";

import { useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";

/** Keep paging and server-side filters together in a bookmarkable URL. */
export function useLedger(filter?: string, searchText?: string) {
  const router = useRouter();
  const path = usePathname();
  const setPage = useCallback(
    (page: number, status = filter, search = searchText) => {
      const query = new URLSearchParams({ page: String(page) });
      if (status && status !== "ALL") query.set("status", status);
      if (search) query.set("search", search);
      router.replace(path + "?" + query, { scroll: false });
    },
    [filter, searchText, router, path],
  );
  return { setPage, refresh: router.refresh };
}
