import { CircularProgress } from "@mui/material";
import clsx from "clsx";
import { ReactNode, useCallback, useEffect, useState } from "react";

import { Pagination } from "@/ui/components/pagination/pagination";

import styles from "./activity-list.module.css";

export type ActivityTone = "mint" | "lilac" | "yellow" | "lime";

export type ActivityItem = {
  key: string;
  // A date that starts with YYYY/MM, used to group rows by month.
  date: string;
  title: ReactNode;
  meta?: ReactNode;
  amount?: string;
  status?: ReactNode;
};

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function monthOf(date: string): string {
  const match = date.match(/^(\d{4})[/-](\d{1,2})/);
  if (!match) return "";
  return `${MONTHS[parseInt(match[2], 10) - 1] ?? ""} ${match[1]}`.trim();
}

// "2026/11/24 10:00:00 +0000" becomes "24 Nov 2026"; anything else is kept.
function dayOf(date: string): string {
  const match = date.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (!match) return date;
  const month = MONTHS[parseInt(match[2], 10) - 1]?.slice(0, 3) ?? match[2];
  return `${parseInt(match[3], 10)} ${month} ${match[1]}`;
}

// Rows grouped by month, each with a coloured icon, a title, the date and the
// amount. `load` fetches one page; it runs again from page 1 when it changes.
export function ActivityList({
  items,
  total,
  loading,
  icon,
  tone,
  load,
  empty,
}: {
  items: ActivityItem[];
  total: number;
  loading: boolean;
  icon: ReactNode;
  tone: ActivityTone;
  load: (page: number, pageSize: number) => void;
  empty: ReactNode;
}): ReactNode {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setPage(1);
    load(1, pageSize);
    // A new report starts at page 1 with the current page size.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  const onPage = useCallback(
    (next: number) => {
      setPage(next);
      load(next, pageSize);
    },
    [load, pageSize],
  );

  const onPageSize = useCallback(
    (size: number) => {
      setPageSize(size);
      setPage(1);
      load(1, size);
    },
    [load],
  );

  if (total < 0 || (loading && items.length === 0))
    return (
      <div className={clsx("flex center", styles.loading)}>
        <CircularProgress color={"inherit"} size={32} />
      </div>
    );
  if (total === 0) return empty;

  const groups: { month: string; rows: ActivityItem[] }[] = [];
  for (const item of items) {
    const month = monthOf(item.date);
    const last = groups[groups.length - 1];
    if (last && last.month === month) last.rows.push(item);
    else groups.push({ month, rows: [item] });
  }

  return (
    <div
      className={clsx("flex col", { [styles.busy]: loading })}
      aria-busy={loading}
    >
      {groups.map(({ month, rows }, index) => (
        <section key={`${month}-${index}`} aria-label={month || undefined}>
          {month ? (
            <h3 className={styles.month} aria-hidden={true}>
              {month}
            </h3>
          ) : null}
          <ul className={styles.list}>
            {rows.map((row) => (
              <li key={row.key} className={styles.item}>
                <span
                  className={clsx(styles.icon, styles[tone])}
                  aria-hidden={true}
                >
                  {icon}
                </span>
                <div className={styles.text}>
                  <p className={styles.title}>{row.title}</p>
                  <p className={"small muted"}>
                    {dayOf(row.date)}
                    {row.meta ? <> · {row.meta}</> : null}
                  </p>
                </div>
                <div className={styles.end}>
                  {row.amount ? (
                    <p className={styles.amount}>{row.amount}</p>
                  ) : null}
                  {row.status}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        onPage={onPage}
        onPageSize={onPageSize}
      />
    </div>
  );
}
