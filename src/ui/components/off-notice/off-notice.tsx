import clsx from "clsx";
import { ReactNode } from "react";
import { useNavigate } from "react-router-dom";

import { ButtonColors } from "@/enums/button.enum";
import { DASHBOARD_PATHS } from "@/paths";
import { Button } from "@/ui/components/button/button";

// Same card as the connection notice, so app-wide notices look alike.
import styles from "../connection-notice/connection-notice.module.css";

// An attention card above the page title while collection is off. Your
// data holds the switch, so the shell leaves the card out there.
export function OffNotice(): ReactNode {
  const navigate = useNavigate();
  return (
    <section
      className={clsx("surface-card is-attn", styles.notice)}
      role={"status"}
      aria-labelledby={"off-title"}
    >
      <span className={styles.mark} aria-hidden={true}>
        <svg viewBox={"0 0 24 24"}>
          <path d={"M12 3v8M6.3 6.8a8 8 0 1 0 11.4 0"} />
        </svg>
      </span>
      <div className={styles.body}>
        <h2 id={"off-title"} className={styles.title}>
          Swash is off
        </h2>
        <p className={styles.text}>
          Nothing is collected and you earn nothing.
        </p>
      </div>
      <Button
        text={"Turn it on"}
        color={ButtonColors.SECONDARY}
        className={styles.retry}
        onClick={() => navigate(DASHBOARD_PATHS.data)}
      />
    </section>
  );
}
