import clsx from "clsx";
import { ReactNode, useContext } from "react";
import { Link, useLocation } from "react-router-dom";

import { SystemMessage } from "@/enums/message.enum";
import { DASHBOARD_PATHS } from "@/paths";
import { CopyButton } from "@/ui/components/copy-button/copy-button";
import { SwashLogo } from "@/ui/components/swash-logo/swash-logo";
import { DarkModeToggle } from "@/ui/components/toggle/dark-mode-toggle";
import { DashboardContext } from "@/ui/context/dashboard.context";
import { useAccountBalance } from "@/ui/hooks/use-account-balance";
import { formatFigure, purgeString } from "@/utils/string.util";
import HelpIcon from "~/images/icons/question.svg?react";

import styles from "./top-bar.module.css";

export function TopBar(): ReactNode {
  const { pathname } = useLocation();
  const { balance } = useAccountBalance();
  const { account } = useContext(DashboardContext);

  // Wallet has its own balance card, so the top bar does not repeat it there.
  const showBalance =
    pathname !== DASHBOARD_PATHS.earnings && !Number.isNaN(balance);
  const onHelp = pathname === DASHBOARD_PATHS.help;

  return (
    <header className={clsx("flex row align-center", styles.container)}>
      <div className={styles.brand}>
        <SwashLogo className={styles.logo} />
      </div>
      {account.wallet ? (
        <div className={styles.uid}>
          <span className={styles.label}>UID</span>
          <span className={styles.wallet} title={account.wallet}>
            {purgeString(account.wallet)}
          </span>
          <CopyButton
            text={account.wallet}
            label={"Copy your UID"}
            message={SystemMessage.SUCCESSFULLY_COPIED_WALLET_ADDRESS}
            className={styles.copy}
          />
        </div>
      ) : null}
      <div className={clsx("flex row nowrap align-center", styles.actions)}>
        {showBalance ? (
          <Link
            to={DASHBOARD_PATHS.earnings}
            className={styles.balance}
            aria-label={`Balance ${formatFigure(balance)} SWASH. Open Wallet`}
          >
            {formatFigure(balance)} SWASH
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
        <DarkModeToggle />
      </div>
    </header>
  );
}
