import { useCallback, useEffect, useState } from "react";

import { helper } from "@/helper";
import { BalanceRes } from "@/types/api/balance.type";

import { useErrorHandler } from "./use-error-handler";

export type BalanceStatus = "loading" | "ready" | "unavailable";

export function useAccountBalance() {
  const { safeRun } = useErrorHandler();

  const [balance, setBalance] = useState<BalanceRes>({
    balance: NaN,
    balanceInUSD: NaN,
  });
  // Lets the UI show a loading or unavailable state instead of "NaN".
  const [status, setStatus] = useState<BalanceStatus>("loading");

  const updateBalance = useCallback(async () => {
    safeRun(
      async () => {
        if (!(await helper("coordinator").isReady())) return;
        setBalance(await helper("payment").getBalance());
        setStatus("ready");
      },
      {
        failure: () => {
          setStatus("unavailable");
        },
      },
    );
  }, [safeRun]);

  useEffect(() => {
    updateBalance();
  }, [updateBalance]);

  return { ...balance, status, updateBalance };
}
