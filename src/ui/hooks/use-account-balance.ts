import {
  createContext,
  createElement,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { helper } from "@/helper";
import { BalanceRes } from "@/types/api/balance.type";

import { useErrorHandler } from "./use-error-handler";

export type BalanceStatus = "loading" | "ready" | "unavailable";

type Balance = BalanceRes & {
  status: BalanceStatus;
  updateBalance: () => Promise<void>;
};

const BalanceContext = createContext<Balance | null>(null);

// Fetches the balance when `enabled`; otherwise stays idle.
function useBalanceState(enabled: boolean): Balance {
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
    if (enabled) updateBalance();
  }, [enabled, updateBalance]);

  return useMemo(
    () => ({ ...balance, status, updateBalance }),
    [balance, status, updateBalance],
  );
}

// One balance request for a whole page tree (the dashboard), shared by every
// place that shows it. It waits for `updateBalance`, which the dashboard
// calls once the app is ready (also after onboarding).
export function BalanceProvider({
  children,
}: {
  children: ReactNode;
}): ReactNode {
  const value = useBalanceState(false);
  return createElement(BalanceContext.Provider, { value }, children);
}

// The shared balance inside a BalanceProvider, or its own request outside
// one (popup, new tab).
export function useAccountBalance(): Balance {
  const shared = useContext(BalanceContext);
  const own = useBalanceState(!shared);
  return shared ?? own;
}
