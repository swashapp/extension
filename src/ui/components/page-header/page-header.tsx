import clsx from "clsx";
import { ReactNode, useContext } from "react";

import { SystemMessage } from "@/enums/message.enum";
import { CopyEndAdornment } from "@/ui/components/input/end-adornments/copy-end-adornment";
import { DashboardContext } from "@/ui/context/dashboard.context";
import { purgeString } from "@/utils/string.util";

import styles from "./page-header.module.css";

// The page title and theme switch live in the dashboard shell
// (SectionTitle, TopBar). This keeps the wallet address line.
export function PageHeader({ uid = true }: { uid?: boolean }): ReactNode {
  const { account } = useContext(DashboardContext);
  const wallet = account.wallet;

  return (
    <div className={clsx("flex col gap16", styles.container)}>
      {uid ? (
        <div
          className={clsx(
            "flex gap4 align-center relative",
            styles.uid,
            styles.desktop,
          )}
        >
          <p className={"small"}>Your UID: {wallet}</p>
          <CopyEndAdornment
            value={wallet}
            toast={SystemMessage.SUCCESSFULLY_COPIED_WALLET_ADDRESS}
            className={styles.position}
          />
        </div>
      ) : null}
      {uid ? (
        <div
          className={clsx(
            "flex gap4 align-center relative",
            styles.uid,
            styles.mobile,
          )}
        >
          <p className={"small"}>Your UID: {purgeString(wallet)}</p>
          <CopyEndAdornment
            value={wallet}
            toast={SystemMessage.SUCCESSFULLY_COPIED_WALLET_ADDRESS}
          />
        </div>
      ) : null}
    </div>
  );
}
