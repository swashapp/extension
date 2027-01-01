import clsx from "clsx";
import {
  ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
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
import {
  ActivityItem,
  ActivityList,
  ActivityTone,
} from "@/ui/components/activity-list/activity-list";
import { SupportingArt } from "@/ui/components/art/supporting-art";
import { Select } from "@/ui/components/input/select";
import { Link } from "@/ui/components/link/link";
import { MultiTabView } from "@/ui/components/multi-tab-view/multi-tab-view";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";
import { useTabParam } from "@/ui/hooks/use-tab-param";
import { formatFigure, purgeString } from "@/utils/string.util";
import CoinsIcon from "~/images/icons/coins.svg?react";
import FriendsIcon from "~/images/icons/friends.svg?react";
import HeartIcon from "~/images/icons/heart.svg?react";
import PageIcon from "~/images/icons/page.svg?react";
import WalletIcon from "~/images/icons/wallet.svg?react";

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

// "12.5000" reads as "12.5", like balances elsewhere; whole numbers stay.
function trimZeros(amount: string | number) {
  const text = String(amount);
  return text.includes(".") ? text.replace(/\.?0+$/, "") : text;
}

function capitalise(text: string) {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

// One history record as a row: what it was, its amount and, if any, status.
function toItem(slug: string, row: Any, index: number, status: ReactNode) {
  const swash = (sign: string) =>
    row.amount !== undefined && row.amount !== ""
      ? `${sign}${formatFigure(trimZeros(row.amount))} SWASH`
      : undefined;
  const base = { key: `${row.date}-${index}`, date: String(row.date ?? "") };
  switch (slug) {
    case "earnings":
      return {
        ...base,
        title: capitalise(row.module) || "Earning",
        amount: swash("+"),
      };
    case "withdrawals":
      return {
        ...base,
        title: row.receiver
          ? `Withdrawal to ${purgeString(row.receiver)}`
          : "Withdrawal",
        meta: [row.network, row.token].filter(Boolean).join(" · "),
        amount:
          row.amount !== undefined
            ? `${trimZeros(row.amount)} ${row.token || "SWASH"}`
            : undefined,
        status,
      };
    case "referral-bonuses":
      return {
        ...base,
        title: "Referral bonus",
        meta: row.referral,
        amount: swash("+"),
      };
    case "donations":
      return { ...base, title: row.charity || "Donation", amount: swash("") };
    default:
      return {
        ...base,
        title: row.offer || row.provider || "Offer",
        meta: row.offer ? row.provider : undefined,
        amount: swash("+"),
        status,
      };
  }
}

// The five report types, each a tab kept in the address (`?tab=`).
const REPORTS = [
  {
    slug: "earnings",
    label: "Earnings",
    one: "earning",
    service: HistoryService.PAYMENT,
    category: PaymentHistory.PAYMENT,
    icon: <CoinsIcon />,
    tone: "mint" as ActivityTone,
  },
  {
    slug: "withdrawals",
    label: "Withdrawals",
    one: "withdrawal",
    service: HistoryService.PAYMENT,
    category: PaymentHistory.WITHDRAW,
    icon: <WalletIcon />,
    tone: "lilac" as ActivityTone,
  },
  {
    slug: "referral-bonuses",
    label: "Referral bonuses",
    one: "referral bonus",
    service: HistoryService.PAYMENT,
    category: PaymentHistory.REFERRAL,
    icon: <FriendsIcon />,
    tone: "pink" as ActivityTone,
  },
  {
    slug: "donations",
    label: "Donations",
    one: "donation",
    service: HistoryService.PAYMENT,
    category: PaymentHistory.DONATE,
    icon: <HeartIcon />,
    tone: "lilac" as ActivityTone,
  },
  {
    slug: "offers",
    label: "Offers",
    one: "offer",
    service: HistoryService.EARN,
    category: OfferStatus.ALL,
    icon: <PageIcon />,
    tone: "pink" as ActivityTone,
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

  // Before the browser paints, so the old rows never show under the new report.
  useLayoutEffect(() => {
    setData([]);
    setTotal(-1);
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
          // Show the empty list instead of a spinner that never ends.
          failure: () => setTotal(0),
          finally: () => {
            setLoading(false);
          },
        },
      );
    },
    [category, safeRun, service],
  );

  const items: ActivityItem[] = useMemo(
    () =>
      data.map((row, index) => {
        let status: ReactNode = undefined;
        if (row.status && typeof row.status === "string") {
          const chip = (
            <span className={statusChip(row.status)}>
              {statusText(row.status)}
            </span>
          );
          const explorer = info?.networks.find(
            (network) => network.name === row.network,
          )?.explorer;
          status =
            row.txHash && explorer ? (
              <Link
                url={explorer + row.txHash}
                newTab
                external
                className={styles.linked}
              >
                {chip}
              </Link>
            ) : (
              chip
            );
        }
        return toItem(report.slug, row, index, status);
      }),
    [data, info, report.slug],
  );

  const view = (
    <ActivityList
      items={items}
      total={total}
      loading={loading}
      icon={report.icon}
      tone={report.tone}
      load={onPageChange}
      empty={
        <div className={clsx("flex col center gap16", styles.empty)}>
          <SupportingArt scene={"empty"} className={styles.cradle} />
          <p className={"card-title"}>No {report.label.toLowerCase()} yet</p>
          <p className={"muted text-center"}>
            Your {report.label.toLowerCase()} will appear here.
          </p>
        </div>
      }
    />
  );

  const tabs = useMemo(
    () =>
      REPORTS.map((item) => ({
        label: <p className={"bold"}>{item.label}</p>,
        content: (
          <div className={"flex col gap16"}>
            {total > 0 ? (
              <p className={"small muted"}>
                {total} {total === 1 ? item.one : item.label.toLowerCase()}
              </p>
            ) : null}
            {view}
          </div>
        ),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, loading, total, report],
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
                  onChange={setOfferStatus}
                />
              </div>
            ) : undefined
          }
        />
      </section>
    </>
  );
}
