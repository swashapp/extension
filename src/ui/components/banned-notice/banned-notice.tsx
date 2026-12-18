import { ReactNode } from "react";

import { SUPPORT_URLS } from "@/paths";
import { Link } from "@/ui/components/link/link";
import { BanKind } from "@/utils/ban.util";

import styles from "./banned-notice.module.css";

// Any page's request that the service refuses for a ban raises the notice
// at once (use-error-handler.ts), not only the account call. Only the
// dashboard shell listens.
type Listener = (kind: BanKind) => void;
const listeners = new Set<Listener>();

export function onBanReported(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Returns true when the banned notice will explain the error.
export function reportBan(kind: BanKind): boolean {
  listeners.forEach((listener) => listener(kind));
  return listeners.size > 0;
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
          {kind === "device"
            ? "Swash has blocked this device, so most of Swash won’t work on it."
            : "Swash has blocked this account, so withdrawals and account changes won’t work."}{" "}
          If you think this is a mistake, contact support with your UID, shown
          at the top of this page.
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
