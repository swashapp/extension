import clsx from "clsx";
import { ReactNode, SyntheticEvent } from "react";

import styles from "./remove.module.css";

export function RemoveButton({
  onClick,
}: {
  onClick: (e: SyntheticEvent) => void;
}): ReactNode {
  return (
    <button
      type={"button"}
      className={clsx("flex row align-center", styles.button)}
      onClick={onClick}
    >
      <span className={styles.icon}>
        <img width={16} height={16} src={"/images/icons/remove.svg"} alt={""} />
      </span>
      <span className={`small ${styles.text}`}>Remove</span>
    </button>
  );
}
