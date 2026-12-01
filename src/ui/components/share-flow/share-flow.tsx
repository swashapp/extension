import clsx from "clsx";
import { CSSProperties, ReactNode } from "react";

import styles from "./share-flow.module.css";

// The website's worked example (invite-friends page): a friend's activity
// earns $375; they keep $300 and $75 goes to Swash; 25% of Swash's share
// ($18.75) is the referral reward, split by the link's ratio.
const EARNED = 375;
const SWASH = 75;
const REWARD = 18.75;

function money(value: number): string {
  return `$${Number.isInteger(value) ? value : value.toFixed(2)}`;
}

type Part = {
  label: string;
  note: string;
  weight: number;
  tone: string;
  // On the path from your friend's earnings to your reward.
  path?: boolean;
};

function Column({ parts }: { parts: Part[] }): ReactNode {
  return (
    <div className={styles.column}>
      {parts
        .filter((part) => part.weight > 0)
        .map((part) => (
          <div
            key={part.tone}
            className={clsx(styles.part, part.tone, {
              [styles.path]: part.path,
            })}
            style={{ flexGrow: part.weight }}
          >
            <b>{part.label}</b>
            <small>{part.note}</small>
          </div>
        ))}
    </div>
  );
}

// The funnel from a column's last slice (`from` percent along) to the whole
// next column; the shape is a CSS clip-path, so narrow cards can turn it.
function Funnel({ from }: { from: number }): ReactNode {
  return (
    <div
      className={styles.funnel}
      style={{ "--from": `${from}%` } as CSSProperties}
      aria-hidden={true}
    />
  );
}

// How a referral bonus is shared (ADR 0017): three columns, each zooming
// into the slice the next one splits. The last follows `share`, the
// referrer's percent. Hovering the chart highlights the path to your
// reward, or to your friend's when their slice is hovered.
export function ShareFlow({ share }: { share: number }): ReactNode {
  const you = (REWARD * share) / 100;
  const keep = EARNED - SWASH;

  return (
    <figure className={styles.flow}>
      <div className={styles.frame}>
        <div className={styles.zoom}>
          <Column
            parts={[
              {
                label: `They keep ${money(keep)}`,
                note: "80% of what your friend earns",
                weight: 80,
                tone: styles.keep,
              },
              {
                label: `Swash ${money(SWASH)}`,
                note: "20%",
                weight: 20,
                tone: styles.swash,
                path: true,
              },
            ]}
          />
          <Funnel from={80} />
          <Column
            parts={[
              {
                label: `Swash keeps ${money(SWASH - REWARD)}`,
                note: "75% of Swash’s share",
                weight: 75,
                tone: styles.swashKeeps,
              },
              {
                label: `Referral reward ${money(REWARD)}`,
                note: "25%",
                weight: 25,
                tone: styles.reward,
                path: true,
              },
            ]}
          />
          <Funnel from={75} />
          <Column
            parts={[
              {
                label: `You ${money(you)}`,
                note: `your ${share}%`,
                weight: share,
                tone: styles.you,
                path: true,
              },
              {
                label: `Your friend ${money(REWARD - you)}`,
                note: `their ${100 - share}%`,
                weight: 100 - share,
                tone: styles.friend,
              },
            ]}
          />
        </div>
      </div>
      <figcaption className={"small muted"}>
        Example amounts from the Swash website when your friend earns{" "}
        {money(EARNED)}. Real rewards depend on what your friends earn.
      </figcaption>
    </figure>
  );
}
