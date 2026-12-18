import { useEffect, useState } from "react";

import { helper } from "@/helper";
import { BanKind, banKindOf, StoredBan } from "@/utils/ban.util";

// The dashboard's ban rule (ADR 0033, ADR 0034) for the popup and the new
// tab: `is_blocked` on the account details, else the ban the background
// stored from any refused call. Undefined while it loads or without a ban.
export function useBan(): BanKind | undefined {
  const [ban, setBan] = useState<BanKind>();

  useEffect(() => {
    let live = true;
    const stored = async () =>
      (
        (await helper("cache")
          .getData("ban")
          .catch(() => undefined)) as StoredBan | undefined
      )?.kind;
    (async () => {
      if (!(await helper("coordinator").isReady())) return;
      let kind: BanKind | undefined;
      try {
        const details = await helper("user").getAccountDetails();
        kind = details.is_blocked ? "account" : await stored();
      } catch (error) {
        kind = banKindOf(error) ?? (await stored());
      }
      if (live) setBan(kind);
    })().catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  return ban;
}
