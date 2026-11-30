import clsx from "clsx";
import { ReactNode, useContext } from "react";
import CopyToClipboard from "react-copy-to-clipboard";
import { Link, useLocation } from "react-router-dom";

import { SystemMessage } from "@/enums/message.enum";
import { DASHBOARD_PATHS } from "@/paths";
import { SwashLogo } from "@/ui/components/swash-logo/swash-logo";
import { toastMessage } from "@/ui/components/toast/toast-message";
import { DarkModeToggle } from "@/ui/components/toggle/dark-mode-toggle";
import { DashboardContext } from "@/ui/context/dashboard.context";
import { useAccountBalance } from "@/ui/hooks/use-account-balance";
import { purgeString } from "@/utils/string.util";
import CopyIcon from "~/images/icons/copy.svg?react";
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
        <div className={clsx("flex align-center gap4", styles.uid)}>
          <span className={"small muted"}>
            Your UID:{" "}
            <span className={styles.wallet} title={account.wallet}>
              {purgeString(account.wallet)}
            </span>
          </span>
          <CopyToClipboard text={account.wallet}>
            <button
              type={"button"}
              className={styles.copy}
              aria-label={"Copy your UID"}
              onClick={() =>
                toastMessage(
                  "success",
                  SystemMessage.SUCCESSFULLY_COPIED_WALLET_ADDRESS,
                )
              }
            >
              <CopyIcon className={styles.icon} aria-hidden={true} />
            </button>
          </CopyToClipboard>
        </div>
      ) : null}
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
        <DarkModeToggle />
      </div>
    </header>
  );
}
