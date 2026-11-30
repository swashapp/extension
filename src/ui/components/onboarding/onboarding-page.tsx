import clsx from "clsx";
import { ReactNode } from "react";

import styles from "./onboarding-page.module.css";

// One onboarding step beside the brand panel: a title, a short intro, the
// step's content and its actions (ADR 0011).
export function OnboardingPage({
  title,
  intro,
  wide,
  navigation,
  children,
}: {
  title?: string;
  intro?: ReactNode;
  wide?: boolean;
  navigation?: ReactNode;
  children: ReactNode;
}): ReactNode {
  return (
    <div
      className={clsx("flex col gap24", styles.container, {
        [styles.wide]: wide,
      })}
    >
      {title || intro ? (
        <div className={"flex col gap8"}>
          {title ? <h1 className={styles.title}>{title}</h1> : null}
          {intro ? <p className={"muted"}>{intro}</p> : null}
        </div>
      ) : null}
      <div className={"flex col gap20"}>{children}</div>
      {navigation}
    </div>
  );
}
