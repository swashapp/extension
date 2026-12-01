import { ReactNode } from "react";

import { SUPPORT_URLS } from "@/paths";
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

// A red banner at the top of every page. The UID (wallet address) stays in
// the top bar, filled from saved details when the service refuses the ban.
export function BannedNotice({ kind }: { kind: BanKind }): ReactNode {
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
          mistake, contact support and include your UID from the top of the
          page.
        </p>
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
