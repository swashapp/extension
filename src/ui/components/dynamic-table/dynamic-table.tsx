import clsx from "clsx";
import { useMemo, useState, useCallback, useEffect, ReactNode } from "react";

import { Pagination } from "@/ui/components/pagination/pagination";
import { Spinner } from "@/ui/components/progress/spinner";

import styles from "./dynamic-table.module.css";

type DataRow = Record<string, string>;

export function DynamicTable({
  data,
  loading,
  total,
  hidePagination,
  onPageChange,
  onPageSizeChange,
  onRowDoubleClick,
  onEmptyDataDisplay,
}: {
  data: DataRow[];
  loading: boolean;
  total: number;
  hidePagination?: boolean;
  onPageChange?: (page: number, pageSize: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  onRowDoubleClick?: (row: DataRow) => void;
  onEmptyDataDisplay?: ReactNode;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [sortColumn, setSortColumn] = useState<string>(
    data[0] && Object.keys(data[0])[0] ? Object.keys(data[0])[0] : "",
  );

  const handleSort = (column: string) => {
    const isAsc = sortColumn === column && sortDirection === "asc";
    setSortDirection(isAsc ? "desc" : "asc");
    setSortColumn(column);
  };

  const columns = useMemo(() => {
    if (data[0]) return Object.keys(data[0]);
    else return [""];
  }, [data]);

  const sortedData = useMemo(() => {
    if (!sortColumn) return data;

    return [...data].sort((a, b) => {
      if (a[sortColumn] < b[sortColumn])
        return sortDirection === "asc" ? -1 : 1;
      if (a[sortColumn] > b[sortColumn])
        return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [data, sortColumn, sortDirection]);

  const handlePageChange = useCallback(
    (newPage: number) => {
      setPage(newPage);
      if (onPageChange) onPageChange(newPage, pageSize);
    },
    [onPageChange, pageSize],
  );

  const handlePageSizeChange = useCallback(
    (newPageSize: number) => {
      setPageSize(newPageSize);
      setPage(1);
      if (onPageSizeChange) onPageSizeChange(newPageSize);
    },
    [onPageSizeChange],
  );

  useEffect(() => {
    if (data.length === 0 && onPageChange) {
      setPage(1);
      onPageChange(page, pageSize);
    }
  }, [data.length, onPageChange, page, pageSize]);

  return (
    <>
      {loading ? (
        <div className={clsx("flex center", styles.loading)}>
          <Spinner size={32} />
        </div>
      ) : total === 0 && onEmptyDataDisplay ? (
        onEmptyDataDisplay
      ) : (
        <>
          <div className={styles.container}>
            <table>
              <thead className={styles.header}>
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col}
                      scope={"col"}
                      aria-sort={
                        sortColumn === col
                          ? sortDirection === "asc"
                            ? "ascending"
                            : "descending"
                          : undefined
                      }
                    >
                      <button
                        type={"button"}
                        className={styles.sort}
                        onClick={() => handleSort(col)}
                      >
                        {col}{" "}
                        {sortColumn === col
                          ? sortDirection === "asc"
                            ? "↑"
                            : "↓"
                          : ""}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className={styles.body}>
                {sortedData.map((row, index) => (
                  <tr
                    key={index}
                    onDoubleClick={() =>
                      onRowDoubleClick && onRowDoubleClick(row)
                    }
                  >
                    {columns.map((col) => (
                      <td key={col}>{row[col]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {hidePagination ? null : (
            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              onPage={handlePageChange}
              onPageSize={handlePageSizeChange}
            />
          )}
        </>
      )}
    </>
  );
}
