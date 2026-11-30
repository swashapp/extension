import clsx from "clsx";
import {
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  HistoryService,
  OfferStatus,
  PaymentHistory,
} from "@/enums/history.enum";
import { helper } from "@/helper";
import { Any } from "@/types/any.type";
import { WithdrawInfoRes } from "@/types/api/withdraw.type";
import { DynamicTable } from "@/ui/components/dynamic-table/dynamic-table";
import { Select } from "@/ui/components/input/select";
import { Link } from "@/ui/components/link/link";
import { MultiTabView } from "@/ui/components/multi-tab-view/multi-tab-view";
import { PageAd } from "@/ui/components/page-ad/page-ad";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";
import { useTabParam } from "@/ui/hooks/use-tab-param";

import styles from "./history.module.css";

function getItems(obj: Any) {
  return Object.values(obj).map((value) => ({
    value: value as string,
    display: value as string,
  }));
}

const earn = getItems(OfferStatus);

const DONE = ["success", "paid", "completed"];
const FAILED = ["failed", "error", "rejected"];
const NEUTRAL = ["terminated", "screen_out"];

// A status chip: green when done, red when failed, grey when closed, yellow
// while it still waits.
function statusChip(status: string) {
  const key = status.toLowerCase();
  return clsx("chip", {
    "is-done": DONE.includes(key),
    "is-failed": FAILED.includes(key),
    "is-neutral": NEUTRAL.includes(key),
  });
}

function statusText(status: string) {
  const text = status.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

// The five report types, each a tab kept in the address (`?tab=`).
const REPORTS = [
  {
    slug: "earnings",
    label: "Earnings",
    one: "earning",
    service: HistoryService.PAYMENT,
    category: PaymentHistory.PAYMENT,
  },
  {
    slug: "withdrawals",
    label: "Withdrawals",
    one: "withdrawal",
    service: HistoryService.PAYMENT,
    category: PaymentHistory.WITHDRAW,
  },
  {
    slug: "referral-bonuses",
    label: "Referral bonuses",
    one: "referral bonus",
    service: HistoryService.PAYMENT,
    category: PaymentHistory.REFERRAL,
  },
  {
    slug: "donations",
    label: "Donations",
    one: "donation",
    service: HistoryService.PAYMENT,
    category: PaymentHistory.DONATE,
  },
  {
    slug: "offers",
    label: "Offers",
    one: "offer",
    service: HistoryService.EARN,
    category: OfferStatus.ALL,
  },
] as const;

const SLUGS = REPORTS.map((report) => report.slug);

export function History(): ReactNode {
  const { safeRun } = useErrorHandler();

  const [tab, setTab] = useTabParam(SLUGS);
  const report = REPORTS[tab];

  const [info, setInfo] = useState<WithdrawInfoRes>();
  const [loading, setLoading] = useState(false);
  const [offerStatus, setOfferStatus] = useState<string>(OfferStatus.ALL);
  const [data, setData] = useState<Any[]>([]);
  const [total, setTotal] = useState<number>(-1);

  const service = report.service;
  const category =
    service === HistoryService.EARN ? offerStatus : report.category;

  // Ignore a response that arrives after the reader switched report type.
  const latest = useRef(`${service}:${category}`);
  latest.current = `${service}:${category}`;

  useEffect(() => {
    setData([]);
  }, [service, category]);

  useEffect(() => {
    if (info) return;
    safeRun(async () => {
      const info = await helper("payment").getWithdrawInfo();
      setInfo(info);
    });
  }, [info, safeRun]);

  const onPageChange = useCallback(
    async (page: number, pageSize: number) => {
      await safeRun(
        async () => {
          setLoading(true);

          const key = `${service}:${category}`;
          const resp = await helper(service).getHistory(
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-expect-error
            category,
            page - 1,
            pageSize,
          );
          if (latest.current !== key) return;

          setData(resp.data);
          setTotal(resp.total);
        },
        {
          finally: () => {
            setLoading(false);
          },
        },
      );
    },
    [category, safeRun, service],
  );

  const onPageSizeChange = useCallback(
    async (pageSize: number) => {
      await onPageChange(1, pageSize);
    },
    [onPageChange],
  );

  const view = useMemo(() => {
    return (
      <DynamicTable
        data={data.map((item) => {
          if (item.status && typeof item.status === "string") {
            if (item.txHash && item.network && info) {
              item.status = (
                <Link
                  url={
                    info?.networks.find(
                      (network) => network.name === item.network,
                    )?.explorer + item.txHash
                  }
                  newTab
                  external
                  className={styles.linked}
                >
                  <span className={statusChip(item.status)}>
                    {statusText(item.status)}
                  </span>
                </Link>
              );
            } else {
              item.status = (
                <span className={statusChip(item.status)}>
                  {statusText(item.status)}
                </span>
              );
            }
            delete item.txHash;
          }
          return item;
        })}
        loading={loading}
        total={total}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        onEmptyDataDisplay={
          <div className={clsx("flex col center gap32", styles.empty)}>
            <img
              src={"/images/misc/cradle-ball.webp"}
              alt={"No history"}
              className={styles.cradle}
            />
            <p className={"text-center"}>
              Your {report.label.toLowerCase()} will appear here.
            </p>
          </div>
        }
      />
    );
  }, [data, loading, total, onPageChange, onPageSizeChange, report, info]);

  const tabs = useMemo(
    () =>
      REPORTS.map((item) => ({
        label: <p className={"bold"}>{item.label}</p>,
        content: (
          <div className={"flex col gap16"}>
            {total >= 0 ? (
              <p className={"small muted"}>
                {total} {total === 1 ? item.one : item.label.toLowerCase()}
              </p>
            ) : null}
            {view}
          </div>
        ),
      })),
    [view, total],
  );

  return (
    <>
      <section className={"surface-card"} aria-label={"History reports"}>
        <MultiTabView
          tabs={tabs}
          label={"Report type"}
          value={tab}
          onTabChange={setTab}
          action={
            service === HistoryService.EARN ? (
              <div className={styles.filter}>
                <Select
                  label={"Filter by"}
                  value={offerStatus}
                  items={earn}
                  onChange={(e) => {
                    setOfferStatus(e.target.value as string);
                  }}
                />
              </div>
            ) : undefined
          }
        />
      </section>
      <PageAd placement={"end"} />
    </>
  );
}
