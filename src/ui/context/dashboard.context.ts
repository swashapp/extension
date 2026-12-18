import { createContext } from "react";

import { InitialAccountInfoRes } from "@/core/data/initial-account";
import { AccountInfoRes } from "@/types/api/account.type";

export const DashboardContext = createContext<{
  account: AccountInfoRes;
  update: (path?: string) => Promise<unknown>;
  // Whether Swash collects data: the same setting as the popup switch.
  active?: boolean;
  setActive: (active: boolean) => Promise<void>;
  // How many of the seven profile questions have no answer.
  profileLeft?: number;
  refreshProfile: () => Promise<void>;
}>({
  account: InitialAccountInfoRes,
  update: async () => undefined,
  setActive: async () => undefined,
  refreshProfile: async () => undefined,
});
