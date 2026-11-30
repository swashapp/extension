import { ReactNode } from "react";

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

// How a referral bonus is shared, as three bars that grow in turn; the last
// one follows `share`, the referrer's percent.
export function ShareFlow({ share }: { share: number }): ReactNode {
  const you = (REWARD * share) / 100;
  const keep = EARNED - SWASH;

  return (
    <figure className={styles.flow}>
      <ol className={styles.steps}>
        <li className={styles.step}>
          <p className={styles.caption}>
            Your friend earns <b>{money(EARNED)}</b>
          </p>
          <div className={styles.bar}>
            <span className={styles.friendKeeps} style={{ flexGrow: keep }}>
              They keep {money(keep)}
            </span>
            <span className={styles.swash} style={{ flexGrow: SWASH }}>
              Swash {money(SWASH)}
            </span>
          </div>
        </li>
        <li className={styles.step}>
          <span className={styles.link} aria-hidden={true}>
            <i />
          </span>
          <p className={styles.caption}>
            A quarter of Swash’s share is the reward: <b>{money(REWARD)}</b>
          </p>
          <div className={styles.bar}>
            <span className={styles.reward}>Referral reward</span>
          </div>
        </li>
        <li className={styles.step}>
          <span className={styles.link} aria-hidden={true}>
            <i />
          </span>
          <p className={styles.caption}>
            Shared by your link’s ratio, {share}:{100 - share}
          </p>
          <div className={styles.bar}>
            <span className={styles.you} style={{ flexGrow: share }}>
              You {money(you)}
            </span>
            <span className={styles.friend} style={{ flexGrow: 100 - share }}>
              Friend {money(REWARD - you)}
            </span>
          </div>
        </li>
      </ol>
      <figcaption className={"small muted"}>
        Example amounts from the Swash website. Real rewards depend on what your
        friends earn.
      </figcaption>
    </figure>
  );
}
