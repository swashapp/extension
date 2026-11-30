import clsx from "clsx";
import { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";

import { DASHBOARD_PATHS } from "@/paths";
import { SwashLogo } from "@/ui/components/swash-logo/swash-logo";
import { DarkModeToggle } from "@/ui/components/toggle/dark-mode-toggle";
import { useAccountBalance } from "@/ui/hooks/use-account-balance";
import HelpIcon from "~/images/icons/question.svg?react";

import styles from "./top-bar.module.css";

export function TopBar(): ReactNode {
  const { pathname } = useLocation();
  const { balance } = useAccountBalance();

  // Wallet has its own balance card, so the top bar does not repeat it there.
  const showBalance =
    pathname !== DASHBOARD_PATHS.earnings && !Number.isNaN(balance);
  const onHelp = pathname === DASHBOARD_PATHS.help;

  return (
    <header className={clsx("flex row nowrap align-center", styles.container)}>
      <div className={styles.brand}>
        <SwashLogo />
      </div>
      <div className={clsx("flex row nowrap align-center", styles.actions)}>
        {showBalance ? (
          <Link
            to={DASHBOARD_PATHS.earnings}
            className={styles.balance}
            aria-label={`Balance ${balance} SWASH. Open Wallet`}
          >
            {balance} SWASH
          </Link>
        ) : null}
        <Link
          to={DASHBOARD_PATHS.help}
          className={clsx(styles.help, { [styles.current]: onHelp })}
          aria-label={"Help"}
          aria-current={onHelp ? "page" : undefined}
        >
          <HelpIcon className={styles.icon} aria-hidden={true} />
        </Link>
        <div className={styles.theme}>
          <DarkModeToggle />
        </div>
      </div>
    </header>
  );
}
