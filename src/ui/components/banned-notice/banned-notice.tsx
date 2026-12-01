import { ReactNode } from "react";

import { SUPPORT_URLS } from "@/paths";
import { AccountInfoRes } from "@/types/api/account.type";
import { CopyButton } from "@/ui/components/copy-button/copy-button";
import { Link } from "@/ui/components/link/link";

import styles from "./banned-notice.module.css";

export type BanKind = "account" | "device";

// The user service rejects a banned account or device with one of these
// messages (users-services-v3 SystemError.BANNED_USER / BANNED_DEVICE).
export function banKindOf(error: unknown): BanKind | undefined {
  const message = String((error as { message?: string })?.message ?? "");
  if (/account is banned/i.test(message)) return "account";
  if (/device is banned/i.test(message)) return "device";
  return undefined;
}

// A red banner at the top of every page: the ban comes first, then the UID
// and wallet address so the user can quote them to support.
export function BannedNotice({
  kind,
  account,
}: {
  kind: BanKind;
  account: Pick<AccountInfoRes, "user_id" | "wallet">;
}): ReactNode {
  return (
    <section className={styles.notice} role={"alert"}>
      <span className={styles.mark} aria-hidden={true}>
        <svg viewBox={"0 0 24 24"}>
          <circle cx={12} cy={12} r={9} />
          <path d={"M5.6 5.6l12.8 12.8"} />
        </svg>
      </span>
      <div className={styles.body}>
        <h2 className={styles.title}>
          {kind === "device"
            ? "This device is banned"
            : "Your account is banned"}
        </h2>
        <p className={styles.text}>
          Most of Swash will not work for this {kind}. If you think this is a
          mistake, contact support and include the details below.
        </p>
        <dl className={styles.ids}>
          {account.user_id ? (
            <div className={styles.id}>
              <dt>UID</dt>
              <dd>
                <code>{account.user_id}</code>
                <CopyButton text={account.user_id} label={"Copy UID"} />
              </dd>
            </div>
          ) : null}
          {account.wallet ? (
            <div className={styles.id}>
              <dt>Wallet address</dt>
              <dd>
                <code>{account.wallet}</code>
                <CopyButton
                  text={account.wallet}
                  label={"Copy wallet address"}
                />
              </dd>
            </div>
          ) : null}
        </dl>
      </div>
      <Link
        url={SUPPORT_URLS.submitTicket}
        external
        newTab
        className={styles.support}
      >
        Contact support
      </Link>
    </section>
  );
}
