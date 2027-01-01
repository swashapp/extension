// Swash Earn offers in Wallet and Earn more (ADR 0043). The popup has its own
// line.
import clsx from "clsx";
import { ReactNode, useState } from "react";

import { DASHBOARD_PATHS, EARN_WEBSITE } from "@/paths";
import { SupportingArt } from "@/ui/components/art/supporting-art";
import { Link } from "@/ui/components/link/link";
import { Skeleton } from "@/ui/components/skeleton/skeleton";
import { useOffers } from "@/ui/hooks/use-offers";
import { Offer, offerCategory } from "@/utils/offer.util";
import { formatFigure } from "@/utils/string.util";
import NextIcon from "~/images/icons/arrow-1.svg?react";

import { OfferPicture, Reward } from "./offer-parts";
import styles from "./offers.module.css";

// Two decimals with grouped thousands, as the balance shows.
function figure(value: number): string {
  return formatFigure(value.toFixed(2));
}

// Wallet, under the balance: the first withdrawal, one offer to grow the
// balance, or the Swash Earn banner when offers fail.
export function WalletOffers(): ReactNode {
  const offers = useOffers();

  if (offers.status === "loading")
    // The offer card's shape: a title over one offer row.
    return (
      <div className={"surface-card flex col gap16"}>
        <Skeleton width={"60%"} height={"1.5rem"} />
        <div className={clsx(styles.row, styles.rowLoading)}>
          <Skeleton
            className={styles.rowPicture}
            borderRadius={"var(--radius-small)"}
          />
          <span className={"flex col gap8"}>
            <Skeleton width={"40%"} height={"0.875rem"} />
            <Skeleton width={"80%"} height={"1rem"} />
            <Skeleton width={"4rem"} height={"1.75rem"} />
          </span>
        </div>
      </div>
    );
  if (offers.status === "none")
    return (
      <Link url={EARN_WEBSITE} external newTab className={styles.banner}>
        <span className={styles.bannerArt} aria-hidden={true}>
          <SupportingArt scene={"offers"} />
        </span>
        <span className={"flex col gap4"}>
          <strong className={styles.bannerTitle}>Swash Earn</strong>
          <span className={"small"}>
            Play a game, try an app, or share your opinion.
          </span>
        </span>
        <span className={styles.bannerArrow} aria-hidden={true}>
          <NextIcon className={"rotate90"} />
        </span>
      </Link>
    );

  const { offer, label, goal } = offers.pick;
  return (
    <section
      className={"surface-card flex col gap16"}
      aria-labelledby={"wallet-offer"}
    >
      {goal ? (
        <>
          <h2 id={"wallet-offer"} className={"card-title"}>
            Your first withdrawal
          </h2>
          <div className={"flex col gap8"}>
            <div
              className={styles.goal}
              role={"progressbar"}
              aria-labelledby={"wallet-offer"}
              aria-valuemin={0}
              aria-valuemax={goal.min}
              aria-valuenow={Math.max(0, goal.min - goal.gap)}
            >
              <span
                style={{
                  width: `${Math.max(0, (1 - goal.gap / goal.min) * 100)}%`,
                }}
              />
            </div>
            <p className={clsx("small", styles.goalLine)}>
              <span>
                <strong>{figure(goal.gap)} SWASH</strong> to go
              </span>
              <span>Minimum {formatFigure(goal.min)} SWASH</span>
            </p>
          </div>
        </>
      ) : (
        <div className={"card-head"}>
          <h2 id={"wallet-offer"} className={"card-title"}>
            Grow your balance
          </h2>
          <Link url={DASHBOARD_PATHS.earnMore} className={"text-link"}>
            All offers
          </Link>
        </div>
      )}
      <button
        type={"button"}
        className={clsx(styles.row, { [styles.inset]: goal })}
        onClick={() => offers.openOffer(offer)}
      >
        <OfferPicture offer={offer} className={styles.rowPicture} />
        <span className={"flex col gap4"}>
          {label ? <span className={styles.label}>{label}</span> : null}
          <span className={styles.name}>{offer.offerName}</span>
          <span>
            <Reward offer={offer} />
          </span>
        </span>
      </button>
    </section>
  );
}

// Earn more's Offers card: one offer at a time, stepped by hand only.
export function OfferPager({
  offers,
  openOffer,
}: {
  offers: Offer[];
  openOffer: (offer: Offer) => Promise<boolean>;
}): ReactNode {
  const [index, setIndex] = useState(0);
  const [stepped, setStepped] = useState(false);
  const offer = offers[index];
  const step = (by: number) => {
    setStepped(true);
    setIndex((index + by + offers.length) % offers.length);
  };

  return (
    <div className={styles.pager}>
      <div aria-live={"polite"}>
        <button
          key={offer.id}
          type={"button"}
          className={clsx(styles.card, { [styles.swap]: stepped })}
          onClick={() => openOffer(offer)}
        >
          <OfferPicture offer={offer} className={styles.cardPicture} />
          <span className={clsx("flex col gap4", styles.cardText)}>
            <span className={styles.name}>{offer.offerName}</span>
            <span className={styles.label}>{offerCategory(offer)}</span>
          </span>
          <Reward offer={offer} />
        </button>
      </div>
      {offers.length > 1 ? (
        <div className={styles.controls}>
          <span className={styles.dots} aria-hidden={true}>
            {offers.map((item, i) => (
              <i key={item.id} className={clsx({ [styles.on]: i === index })} />
            ))}
          </span>
          <span className={styles.arrows}>
            <button
              type={"button"}
              aria-label={"Previous offer"}
              onClick={() => step(-1)}
            >
              <NextIcon className={"rotate270"} aria-hidden={true} />
            </button>
            <button
              type={"button"}
              aria-label={"Next offer"}
              onClick={() => step(1)}
            >
              <NextIcon className={"rotate90"} aria-hidden={true} />
            </button>
          </span>
        </div>
      ) : null}
    </div>
  );
}
