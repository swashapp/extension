// The offer picture and reward pill, shared with the popup without the
// dashboard's router and art (ADR 0036, ADR 0043).
import clsx from "clsx";
import { ReactNode, useState } from "react";

import { Offer, offerCategoryKey, offerReward } from "@/utils/offer.util";

import styles from "./offers.module.css";

// The category's art (public/images/offers) stands in when an offer has no
// picture or it fails to load (CPX surveys come without one). Other
// categories get "other".
const CATEGORY_ART = new Set([
  "app",
  "casino",
  "crypto",
  "deposit",
  "freetrial",
  "game",
  "purchase",
  "quiz",
  "signup",
  "survey",
]);

function categoryArt(offer: Offer): string {
  const key = offerCategoryKey(offer);
  return `/images/offers/${CATEGORY_ART.has(key) ? key : "other"}.svg`;
}

export function OfferPicture({
  offer,
  className,
}: {
  offer: Offer;
  className?: string;
}): ReactNode {
  // Keyed by URL, so the pager's next offer gets a fresh try.
  const [failed, setFailed] = useState<string>();
  return (
    <span className={clsx(styles.picture, className)}>
      {offer.image && failed !== offer.image ? (
        <img
          src={offer.image}
          alt={""}
          loading={"lazy"}
          referrerPolicy={"no-referrer"}
          onError={() => setFailed(offer.image)}
        />
      ) : (
        <img src={categoryArt(offer)} alt={""} />
      )}
    </span>
  );
}

export function Reward({
  offer,
  className,
}: {
  offer: Offer;
  className?: string;
}): ReactNode {
  return (
    <span className={clsx(styles.reward, className)}>
      ${offerReward(offer).toFixed(2)}
    </span>
  );
}
