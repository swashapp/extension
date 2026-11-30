import {
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import clsx from "clsx";
import { useMemo, useState, useCallback, useEffect, ReactNode } from "react";

import ArrowIcon from "~/images/icons/arrow-1.svg?react";

import styles from "./dynamic-table.module.css";

type DataRow = Record<string, string>;

const PAGE_SIZES = [10, 25, 50];

// Page numbers to show: the first, the last, and the current one with its
// neighbours; gaps become an ellipsis.
function pageList(page: number, pages: number): (number | "gap")[] {
  const wanted = new Set([1, pages, page - 1, page, page + 1]);
  const list: (number | "gap")[] = [];
  for (let n = 1; n <= pages; n++) {
    if (wanted.has(n)) list.push(n);
    else if (list[list.length - 1] !== "gap") list.push("gap");
  }
  return list;
}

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

  const pages = Math.max(1, Math.ceil(total / pageSize));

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
          <CircularProgress color={"inherit"} size={32} />
        </div>
      ) : total === 0 && onEmptyDataDisplay ? (
        onEmptyDataDisplay
      ) : (
        <>
          <TableContainer component={Paper} className={styles.container}>
            <Table size={"medium"}>
              <TableHead className={styles.header}>
                <TableRow>
                  {columns.map((col) => (
                    <TableCell
                      key={col}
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
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody className={styles.body}>
                {sortedData.map((row, index) => (
                  <TableRow
                    key={index}
                    onDoubleClick={() =>
                      onRowDoubleClick && onRowDoubleClick(row)
                    }
                  >
                    {columns.map((col) => (
                      <TableCell key={col}>{row[col]}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {hidePagination ? null : (
            <nav className={styles.pagination} aria-label={"Pagination"}>
              <div
                className={"flex align-center gap12"}
                role={"group"}
                aria-label={"Rows per page"}
              >
                <span className={"small muted"} aria-hidden={true}>
                  Rows
                </span>
                <div className={styles.sizes}>
                  {PAGE_SIZES.map((size) => (
                    <button
                      key={size}
                      type={"button"}
                      className={clsx(styles.size, {
                        [styles.selected]: size === pageSize,
                      })}
                      aria-pressed={size === pageSize}
                      onClick={() => handlePageSizeChange(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
              <div className={"flex align-center gap16 wrap"}>
                <p className={"small muted"} aria-live={"polite"}>
                  {Math.min(total, (page - 1) * pageSize + 1)}–
                  {Math.min(total, page * pageSize)} of {total}
                </p>
                <div className={styles.pages}>
                  <button
                    type={"button"}
                    className={styles.page}
                    aria-label={"Previous page"}
                    disabled={page <= 1}
                    onClick={() => handlePageChange(page - 1)}
                  >
                    <ArrowIcon className={"rotate270"} aria-hidden={true} />
                  </button>
                  {pageList(page, pages).map((item, index) =>
                    item === "gap" ? (
                      <span
                        key={`gap-${index}`}
                        className={styles.gap}
                        aria-hidden={true}
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type={"button"}
                        className={clsx(styles.page, {
                          [styles.selected]: item === page,
                        })}
                        aria-label={`Page ${item}`}
                        aria-current={item === page ? "page" : undefined}
                        onClick={() => handlePageChange(item)}
                      >
                        {item}
                      </button>
                    ),
                  )}
                  <button
                    type={"button"}
                    className={styles.page}
                    aria-label={"Next page"}
                    disabled={page >= pages}
                    onClick={() => handlePageChange(page + 1)}
                  >
                    <ArrowIcon className={"rotate90"} aria-hidden={true} />
                  </button>
                </div>
              </div>
            </nav>
          )}
        </>
      )}
    </>
  );
}
