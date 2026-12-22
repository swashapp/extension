import clsx from "clsx";
import { ComponentPropsWithoutRef, ReactNode } from "react";

import styles from "./switch.module.css";

// Website switch (ADR 0003): a 48×28 track with a 3:1 control boundary, lilac
// when on, a focus ring, and a 44 px tall hit area. `size="small"` gives a
// 40×24 track for dense lists such as the popup and the new-tab panel.
export function Switch({
  size,
  ...input
}: Omit<ComponentPropsWithoutRef<"input">, "size"> & {
  size?: "small";
}): ReactNode {
  return (
    <span className={clsx(styles.switch, { [styles.small]: size })}>
      <input type={"checkbox"} className={"cover-input"} {...input} />
      <span className={styles.track} aria-hidden={true} />
    </span>
  );
}
