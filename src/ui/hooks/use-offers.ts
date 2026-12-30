import { useCallback, useEffect, useMemo, useState } from "react";
import { tabs } from "webextension-polyfill";

import { helper } from "@/helper";
import { useAccountBalance } from "@/ui/hooks/use-account-balance";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";
import {
  lowestMinimum,
  Offer,
  OfferPick,
  pickOffer,
  usableOffers,
} from "@/utils/offer.util";

export type Offers =
  // Loading: Wallet and the popup show a placeholder (ADR 0056).
  | { status: "loading" }
  // Offers failed or none are left: each place shows its fallback.
  | { status: "none" }
  // `offers` is lead first, up to three.
  | { status: "ready"; pick: OfferPick; offers: Offer[] };

// The one offer rule for Wallet, the popup and Earn more (ADR 0043).
export function useOffers(): Offers & {
  openOffer: (offer: Offer) => Promise<boolean>;
} {
  const { safeRun } = useErrorHandler();
  const { balance, balanceInUSD, status } = useAccountBalance();
  const [offers, setOffers] = useState<Offer[] | null>();
  const [min, setMin] = useState<number>();

  useEffect(() => {
    let live = true;
    (async () => {
      if (!(await helper("coordinator").isReady())) return;
      // Failures fall back quietly to each place's fallback, without a toast.
      const [list, info] = await Promise.allSettled([
        helper("earn").getOffers(),
        helper("payment").getWithdrawInfo(),
      ]);
      if (!live) return;
      setMin(info.status === "fulfilled" ? lowestMinimum(info.value) : NaN);
      setOffers(
        list.status === "fulfilled"
          ? usableOffers(list.value?.data ?? [])
          : null,
      );
    })().catch(() => live && setOffers(null));
    return () => {
      live = false;
    };
  }, []);

  const openOffer = useCallback(
    async (offer: Offer) =>
      !!(await safeRun(async () => {
        const url = await helper("earn").getOfferUrl(
          offer.provider,
          offer.offerId,
        );
        // Only web links open from the offer link call.
        if (!/^https?:\/\//i.test(url)) throw new Error();
        await tabs.create({ url, active: true });
        return true;
      })),
    [safeRun],
  );

  const state = useMemo<Offers>(() => {
    if (offers === null) return { status: "none" };
    if (offers === undefined || min === undefined || status === "loading")
      return { status: "loading" };
    const pick = pickOffer(offers, balance, balanceInUSD, min);
    return pick
      ? { status: "ready", pick, offers: offers.slice(0, 3) }
      : { status: "none" };
  }, [offers, min, status, balance, balanceInUSD]);

  return { ...state, openOffer };
}
