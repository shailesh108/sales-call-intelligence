import { useEffect, useMemo, useState } from "react";

export const DEFAULT_TABLE_PAGE_SIZE = 10;

/**
 * Client-side table pagination. Resets to page 1 when `totalItems` changes (e.g. filters).
 */
export function useTablePagination(totalItems: number, pageSize = DEFAULT_TABLE_PAGE_SIZE) {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(Math.max(0, totalItems) / pageSize));

  useEffect(() => {
    setPage(1);
  }, [totalItems]);

  useEffect(() => {
    setPage((p) => Math.min(p, totalPages));
  }, [totalPages]);

  const range = useMemo(() => {
    const start = (page - 1) * pageSize;
    return { start, end: start + pageSize };
  }, [page, pageSize]);

  return { page, setPage, totalPages, range, pageSize };
}
