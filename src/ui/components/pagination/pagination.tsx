import clsx from "clsx";
import { ReactNode } from "react";

import ArrowIcon from "~/images/icons/arrow-1.svg?react";

import styles from "./pagination.module.css";

export const PAGE_SIZES = [10, 25, 50];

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

// Rows per page, the visible range, and numbered pages with arrows.
export function Pagination({
  page,
  pageSize,
  total,
  onPage,
  onPageSize,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize: (pageSize: number) => void;
}): ReactNode {
  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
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
              onClick={() => onPageSize(size)}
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
            onClick={() => onPage(page - 1)}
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
                onClick={() => onPage(item)}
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
            onClick={() => onPage(page + 1)}
          >
            <ArrowIcon className={"rotate90"} aria-hidden={true} />
          </button>
        </div>
      </div>
    </nav>
  );
}
